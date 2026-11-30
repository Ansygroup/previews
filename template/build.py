#!/usr/bin/env python3
"""Stash Camp client-site template.

One source for every Stash Camp site: `template/sites/<slug>.json` (content + brand + contact + lead
settings) merged over `template/defaults.json`, rendered with the shared CSS/JS into `demos/<slug>/`.

    python3 template/build.py            # build every config in template/sites/
    python3 template/build.py dental     # build one

Output per site: index.html, style.css, LICENSES.md, README.md, fonts/OFL-*.txt (+ woff2 if present in
template/fonts/). Shared, cached across sites: demos/_shared/site.js, demos/_shared/hero3d.js (lazy 3D).
See template/STANDARD.md for the rules this enforces.
"""
import html, os, re, sys, json, shutil, copy, gzip
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
OUT = os.path.join(REPO, 'demos')
SHARED = os.path.join(OUT, '_shared')
FONTS = os.path.join(HERE, 'fonts')          # woff2 files (binary, added by hand) + OFL texts
E = html.escape

S = 'fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"'
ICONS = json.load(open(os.path.join(HERE, 'icons.json')))


def ico(name, cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<svg viewBox="0 0 24 24" {S} aria-hidden="true"{c}>{ICONS[name]}</svg>'


def merge(a, b):
    out = copy.deepcopy(a)
    for k, v in b.items():
        if isinstance(v, dict) and isinstance(out.get(k), dict):
            out[k] = merge(out[k], v)
        else:
            out[k] = v
    return out


def load(slug):
    d = json.load(open(os.path.join(HERE, 'defaults.json')))
    s = json.load(open(os.path.join(HERE, 'sites', slug + '.json')))
    return merge(d, s)


def tel_href(site):
    return 'tel:' + site['contact']['tel']


def wa_href(site):
    num = re.sub(r'\D', '', site['contact'].get('whatsapp') or '')
    if not num:
        return None
    msg = site['contact'].get('whatsapp_text') or f"Hi {site['short']}, I have a question."
    return f'https://wa.me/{num}?text={quote(msg)}'


def ev(name):
    return f' data-ev="{name}"'


def lead_mode(site):
    return site['lead'].get('mode', 'demo')


def cta_href(site, fallback):
    """Primary lead CTA target. In google_form mode every lead CTA goes to the external form."""
    if lead_mode(site) == 'google_form' and site['lead'].get('form_url'):
        return site['lead']['form_url']
    return fallback


def cta_attrs(href):
    return ' target="_blank" rel="noopener"' if href.startswith('http') else ''


def newtab(href):
    return '<span class="sr-only"> (opens in a new tab)</span>' if href.startswith('http') else ''


def btn(site, label, href, icon, kind, evname=None):
    if href.startswith('#') and kind in ('primary', 'accent'):
        href = cta_href(site, href)
    if not evname:
        evname = 'call' if href.startswith('tel:') else ('whatsapp' if 'wa.me' in href else ('cta' if kind in ('primary', 'accent') else 'link'))
    return f'<a class="btn btn-{kind}" href="{E(href)}"{cta_attrs(href)}{ev(evname)}>{ico(icon)}<span>{E(label)}</span>{newtab(href)}</a>'


# ------------------------------------------------------------------ forms
def field(f, formid):
    name, label, typ, opt = f
    fid = f'{formid}-{name}'
    req = name in ('name', 'phone')
    if typ == 'select':
        opts = ''.join(f'<option>{E(o)}</option>' for o in opt)
        ctl = f'<select id="{fid}" name="{name}">{opts}</select>'
    elif typ == 'textarea':
        ctl = f'<textarea id="{fid}" name="{name}" maxlength="2000"></textarea>'
    else:
        ac = f' autocomplete="{opt}"' if opt else ''
        ctl = f'<input id="{fid}" name="{name}" type="{typ}"{ac}{" required" if req else ""} maxlength="200">'
    return f'<div class="field"><label for="{fid}">{E(label)}</label>{ctl}</div>'


def honeypot(formid):
    # Off-screen field that people never see; bots that fill every input are dropped silently.
    return (f'<div class="hp" aria-hidden="true"><label for="{formid}-website">Leave this field empty</label>'
            f'<input id="{formid}-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>')


def privacy_note(site):
    if lead_mode(site) == 'demo':
        return 'Demo form: nothing is sent or stored.'
    return site['lead'].get('privacy_note', 'We only use these details to reply to you.')


def form_html(site, fm):
    fields = list(fm['fields'])
    if fm.get('email_field') and not any(f[0] == 'email' for f in fields):
        fields.insert(2, ['email', 'Email (optional)', 'email', 'email'])
    body, row = [], []
    for f in fields:
        if f[2] == 'textarea':
            if row:
                body.append('<div class="row">' + ''.join(row) + '</div>'); row = []
            body.append(field(f, fm['id']))
        else:
            row.append(field(f, fm['id']))
            if len(row) == 2:
                body.append('<div class="row">' + ''.join(row) + '</div>'); row = []
    if row:
        body.append('<div class="row">' + ''.join(row) + '</div>')
    ts = ''
    if site['lead'].get('turnstile_sitekey'):
        ts = f'<div class="cf-turnstile" data-sitekey="{E(site["lead"]["turnstile_sitekey"])}"></div>'
    return (f'<form class="form" data-lead data-type="{E(fm.get("type", "lead"))}" novalidate aria-label="{E(fm["title"])}">' + ''.join(body) + honeypot(fm['id']) + ts +
            f'<div class="form-foot"><p class="sample-note">{ico("info")}<span>{E(privacy_note(site))}</span></p>'
            f'<button class="btn btn-primary" type="submit">{E(fm["button"])}</button></div>'
            f'<p class="form-err" role="alert" hidden></p></form>')


def convert_extra_forms(site, h):
    """Pre-rendered extra sections may carry `data-demo` forms; route them through the shared lead handler."""
    n = [0]

    def repl(m):
        tag = m.group(0)
        lab = re.search(r'aria-label="([^"]+)"', tag)
        t = 'catering' if lab and 'atering' in lab.group(1) else 'lead'
        return tag.replace('data-demo', f'data-lead data-type="{t}"')
    h = re.sub(r'<form class="form" data-demo[^>]*>', repl, h)
    h = re.sub(r'<p class="ok"[^>]*>.*?</p>', '<p class="form-err" role="alert" hidden></p>', h)

    def hp(m):
        n[0] += 1
        return honeypot(f'x{n[0]}') + m.group(1)
    h = re.sub(r'(<div class="form-foot">)', hp, h)
    return h.replace('Demo form: nothing is sent or stored.', privacy_note(site))


# ------------------------------------------------------------------ sections
def slider_html(sl):
    items = []
    for s in sl['slides']:
        if sl.get('menu'):
            k, t, rows = s
            lis = ''.join(f'<li><span>{E(a)}</span><span>{E(b)}</span></li>' for a, b in rows)
            items.append(f'<li class="slide"><p class="k">{E(k)}</p><h3>{E(t)}</h3><ul>{lis}</ul></li>')
        else:
            k, t, p = s
            items.append(f'<li class="slide"><p class="k">{E(k)}</p><h3>{E(t)}</h3><p>{E(p)}</p></li>')
    return (f'<div class="slider" data-slider><ul class="slides" tabindex="0" aria-label="{E(sl["title"])}, use left and right arrow keys">' + ''.join(items) + '</ul>'
            f'<div class="slider-ctl"><div class="dots"></div><div class="arrows"><button type="button" data-prev aria-label="Previous slide">{ico("left")}</button>'
            f'<button type="button" data-next aria-label="Next slide">{ico("right")}</button></div></div></div>')


def work_thumb(i, c):
    """Abstract, brand-coloured composition: no people, no photos. Varies by index."""
    b = c['brand']
    a = c.get('work_accent') or c.get('on_dark_accent') or b
    s = c.get('soft', '#eeeeee')
    shapes = [
        f'<rect x="24" y="28" width="150" height="16" rx="8" fill="{b}" opacity=".9"/><rect x="24" y="56" width="96" height="10" rx="5" fill="{b}" opacity=".35"/><circle class="drift" cx="232" cy="92" r="46" fill="{a}" opacity=".7"/><rect x="24" y="108" width="64" height="24" rx="12" fill="{b}"/>',
        f'<circle class="drift" cx="80" cy="84" r="52" fill="{b}" opacity=".85"/><rect x="150" y="40" width="110" height="12" rx="6" fill="{b}" opacity=".45"/><rect x="150" y="62" width="80" height="12" rx="6" fill="{b}" opacity=".25"/><rect x="150" y="98" width="60" height="24" rx="12" fill="{a}"/>',
        f'<path class="drift" d="M-20 132 C 70 70, 150 150, 320 70 L320 180 L-20 180Z" fill="{b}" opacity=".8"/><rect x="24" y="28" width="120" height="14" rx="7" fill="{b}" opacity=".6"/><circle cx="250" cy="40" r="14" fill="{a}"/>',
        f'<rect class="drift" x="170" y="22" width="96" height="116" rx="14" fill="{b}" opacity=".85"/><rect x="186" y="40" width="64" height="8" rx="4" fill="#fff" opacity=".8"/><rect x="24" y="44" width="110" height="14" rx="7" fill="{b}" opacity=".5"/><rect x="24" y="70" width="80" height="10" rx="5" fill="{b}" opacity=".3"/><circle cx="44" cy="118" r="16" fill="{a}"/>',
    ]
    return f'<svg class="wthumb" viewBox="0 0 300 160" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="300" height="160" fill="{s}"/>{shapes[i % 4]}</svg>'


def work_html(site):
    w = site.get('work')
    if not w:
        return ''
    cards = []
    for i, it in enumerate(w['items']):
        t, p, tag = it[:3]
        cards.append(f'<li class="wcard rv" style="--i:{i}">{work_thumb(i, site["colors"])}<div class="wbody"><span class="wtag">{E(tag)}</span><h3>{E(t)}</h3><p>{E(p)}</p></div></li>')
    note = w.get('note') or ('Samples to show the style. Not real client work.' if site.get('demo') else '')
    notep = f'<p class="sample-note rv">{ico("info")}<span>{E(note)}</span></p>' if note else ''
    return (f'<section id="work" class="work" aria-labelledby="wk-h"><div class="wrap"><div class="sec-head rv"><span class="eyebrow">{E(w["eyebrow"])}</span>'
            f'<h2 id="wk-h">{E(w["title"])}</h2><p class="lede">{E(w["lede"])}</p></div><ul class="wgrid">{"".join(cards)}</ul>{notep}</div></section>')


def action_bar(site):
    """Phone-only sticky bar: call, WhatsApp, main CTA. Numbers come from the CLIENT's config only."""
    items = [f'<a href="{tel_href(site)}"{ev("call_bar")}>{ico("phone")}<span>Call</span></a>']
    wa = wa_href(site)
    if wa:
        items.append(f'<a href="{E(wa)}" target="_blank" rel="noopener"{ev("whatsapp_bar")}>{ico("chat")}<span>WhatsApp</span><span class="sr-only"> (opens in a new tab)</span></a>')
    href = cta_href(site, site['cta'][1])
    items.append(f'<a class="ab-cta" href="{E(href)}"{cta_attrs(href)}{ev("cta_bar")}>{ico("calendar")}<span>{E(site.get("cta_short", site["cta"][0]))}</span>{newtab(href)}</a>')
    return f'<nav class="abar" aria-label="Quick contact">{"".join(items)}</nav>'


def render(site):
    c = site['colors']
    con = site['contact']
    PHONE, TEL = con['phone'], tel_href(site)
    ADDR1, ADDR2 = con['address']
    sample = site.get('demo')
    var = ''.join(f'--{k.replace("_", "-")}:{v};' for k, v in c.items())
    var += f"--display:{site['display']};--text:{site['text']};--dw:{site['dw']};--dls:{site['dls']};--radius:{site['radius']};--radius-btn:{site['radius_btn']};"
    faces = ''.join(f"@font-face{{font-family:'{fam}';src:url(fonts/{file}.woff2) format('woff2');font-weight:{w};font-style:normal;font-display:swap}}" for fam, file, w in site['fonts'])
    css = (faces + f':root{{{var}}}\n' + open(os.path.join(HERE, 'base.css')).read() + '\n' +
           open(os.path.join(HERE, 'sections.css')).read() + '\n' + site.get('extra_css', '') + (site.get('three') or {}).get('css', ''))
    navlinks = ''.join(f'<a href="{h}">{E(t)}</a>' for t, h in site['nav'])
    ebar = ''
    if site.get('emergency'):
        ebar = (f'<div class="ebar"><div class="wrap"><span>{E(site.get("emergency_text", "Burst pipe, no power or no heat?"))}</span>'
                f'<a href="{TEL}"{ev("call_emergency")}>{ico("phone")}Emergency line {E(PHONE)}</a></div></div>')
    ch = cta_href(site, site['cta'][1])
    head = (f'{ebar}<header class="site-head"><div class="wrap"><a class="brand" href="#top">{site["mark"]}<span><b>{E(site["short"])}</b><small>{E(site["kind"])}</small></span></a>'
            f'<nav class="nav" aria-label="Main">{navlinks}</nav><div class="head-right"><a class="btn btn-primary head-cta" href="{E(ch)}"{cta_attrs(ch)}{ev("cta_header")}>{E(site["cta"][0])}{newtab(ch)}</a>'
            f'<details class="menu"><summary aria-label="Open menu">{ico("menu")}</summary><nav class="menu-panel" aria-label="Mobile">{navlinks}</nav></details></div></div></header>')
    notes = ''.join(f'<li>{E(n)}</li>' for n in site['hero_note'])
    wa = wa_href(site)
    wa_line = (f'<p class="hero-alt">Or message us on <a href="{E(wa)}" target="_blank" rel="noopener"{ev("whatsapp_hero")}>WhatsApp<span class="sr-only"> (opens in a new tab)</span></a></p>') if wa else ''
    three = site.get('three') or {}
    host = ''
    if three.get('shape'):
        host = (f' data-3d="{E(three["shape"])}" data-3d-colors="{E(",".join(three["colors"]))}" data-3d-src="{E(site.get("shared_path", "../_shared/"))}hero3d.js"'
                f' data-3d-min="{three.get("min_width", 0)}" data-3d-offset="{E(",".join(str(x) for x in three.get("offset", [0, 0])))}" data-3d-scale="{three.get("scale", 1)}"')
    art = site['hero_art'].replace('<div class="hero-art"', '<div class="hero-art"' + host, 1)
    hero = (f'<section class="hero{" dark" if site.get("hero_dark") else ""}" id="top" aria-labelledby="h1"><div class="wrap"><div class="hero-copy"><span class="eyebrow">{E(site["eyebrow"])}</span>'
            f'<h1 id="h1">{E(site["h1"])}</h1><p class="lede">{E(site["lede"])}</p><div class="btns">{"".join(btn(site, *b) for b in site["hero_btns"])}</div>{wa_line}<ul class="hero-note">{notes}</ul></div>'
            f'{art}</div></section>')
    cards = []
    for sv in site['services']:
        icon, t, p = sv[:3]
        pr = f'<p class="price"><span>Sample price</span>{E(sv[3])}</p>' if len(sv) > 3 else ''
        cards.append(f'<article class="card rv"><span class="ico">{ico(icon)}</span><h3>{E(t)}</h3><p>{E(p)}</p>{pr}</article>')
    gcls = 'c4' if len(site['services']) == 4 else 'c3'
    sid = site.get('services_id', 'services')
    parts = site['services_lede'].split('.')
    rest = '.'.join(parts[1:]).strip()
    services = (f'<section id="{sid}" aria-labelledby="sv-h"><div class="wrap"><div class="sec-head rv"><span class="eyebrow">{E(site["services_title"])}</span>'
                f'<h2 id="sv-h">{E(parts[0])}.</h2>{("<p class=lede>" + E(rest) + "</p>") if rest else ""}</div><div class="grid {gcls}">{"".join(cards)}</div></div></section>')
    sl = site['slider']
    slider = (f'<section id="{sl["id"]}" class="{sl["cls"]}" aria-labelledby="sl-h"><div class="wrap"><div class="sec-head rv"><span class="eyebrow">{E(sl["eyebrow"])}</span>'
              f'<h2 id="sl-h">{E(sl["title"])}</h2><p class="lede">{E(sl["lede"])}</p></div><div class="rv">{slider_html(sl)}</div></div></section>')
    steps = ''.join(f'<li class="rv"><h3>{E(t)}</h3><p>{E(p)}</p></li>' for t, p in site['steps'])
    stepsec = (f'<section id="{site["steps_id"]}" class="{"dark" if site["steps_dark"] else ""}" aria-labelledby="st-h"><div class="wrap"><div class="sec-head rv"><span class="eyebrow">How it works</span>'
               f'<h2 id="st-h">{E(site["steps_title"])}</h2><p class="lede">{E(site["steps_lede"])}</p></div><ol class="steps">{steps}</ol></div></section>')
    rows = ''.join(f'<tr{" class=closed" if v.lower().startswith("closed") else ""}><th scope="row">{E(d)}</th><td>{E(v)}</td></tr>' for d, v in site['hours'])
    fm = site['form']
    wa_btn = (f'<a class="btn btn-ghost" href="{E(wa)}" target="_blank" rel="noopener"{ev("whatsapp_hours")}>{ico("chat")}<span>WhatsApp</span><span class="sr-only"> (opens in a new tab)</span></a>') if wa else ''
    cap = f'<caption class="sample-note" style="caption-side:bottom;padding-top:16px">{ico("info")}<span>Sample hours for this design.</span></caption>' if sample else ''
    snote = f'<p class="sample-note">{ico("info")}<span>Sample address and phone number.</span></p>' if sample else ''
    hours = (f'<section id="hours" aria-labelledby="hr-h"><div class="wrap"><div class="sec-head rv"><span class="eyebrow">Visit</span><h2 id="hr-h">{E(site["hours_title"])}</h2></div>'
             f'<div class="info"><div class="panel rv"><table class="hours">{cap}<tbody>{rows}</tbody></table></div>'
             f'<div class="panel rv"><div class="kv"><span>Address</span><address><b>{E(ADDR1)}</b><b>{E(ADDR2)}</b></address></div><div class="kv"><span>Phone</span><a href="{TEL}"{ev("call_hours")}>{E(PHONE)}</a></div>'
             f'<div class="btns">{btn(site, "Call now", TEL, "phone", "primary", "call_hours_btn")}{wa_btn}</div>{snote}</div></div></div></section>')
    if lead_mode(site) == 'google_form':
        fu = site['lead']['form_url']
        mail = con.get('email')
        mail_line = f'<p class="hero-alt">Prefer email? <a href="mailto:{E(mail)}"{ev("email_form")}>{E(mail)}</a></p>' if mail else ''
        form_block = (f'<div class="panel lead-out"><h3>{E(fm["title"])}</h3><p>{E(site["lead"].get("form_blurb", "Our request form opens in a new tab."))}</p>'
                      f'<div class="btns"><a class="btn btn-primary" href="{E(fu)}" target="_blank" rel="noopener"{ev("cta_form")}><span>{E(fm["button"])}</span><span class="sr-only"> (opens in a new tab)</span></a></div>{mail_line}</div>')
    else:
        form_block = form_html(site, fm)
    formsec = (f'<section id="{fm["id"]}" class="soft" aria-labelledby="fm-h"><div class="wrap info"><div class="rv" style="display:grid;gap:20px;align-content:start"><span class="eyebrow">Contact</span>'
               f'<h2 id="fm-h">{E(fm["title"])}</h2><p class="lede">{E(fm["lede"])}</p><p class="kv"><span>Prefer to talk?</span><a href="{TEL}"{ev("call_form")}>{E(PHONE)}</a></p></div><div class="rv">{form_block}</div></div></section>')
    footlinks = ''.join(f'<li><a href="{h}">{E(t)}</a></li>' for t, h in site['nav'])
    base = ('<span><strong>Sample design by Stash Camp</strong></span><span>All names, prices, hours and details on this page are samples.</span>' if sample
            else f'<span>&copy; {E(site["name"])}</span><span>Site by Stash Camp</span>')
    foot = (f'<footer class="site-foot"><div class="wrap"><div class="foot-top"><div style="display:grid;gap:16px"><a class="brand" href="#top">{site["mark"]}<span><b>{E(site["name"])}</b><small>{E(site["kind"])}</small></span></a>'
            f'<p style="color:var(--foot-muted);max-width:44ch">{E(ADDR1)}, {E(ADDR2)} &middot; <a href="{TEL}">{E(PHONE)}</a></p></div><ul class="foot-links">{footlinks}</ul></div><div class="foot-base">{base}</div></div></footer>')
    chat = ''
    if site.get('chat'):
        qs = ''.join(f'<button type="button" data-a="{E(a)}">{E(q)}</button>' for q, a in site['chat'])
        chat = (f'<div class="chat"><div class="chat-panel" id="chat-panel" role="dialog" aria-label="Ask us, demo chat" hidden><div class="chat-top"><div><b>Ask us</b><span>Demo chat with preset answers</span></div>'
                f'<button type="button" class="chat-close" aria-label="Close chat">{ico("x")}</button></div><div class="chat-log" aria-live="polite"><div class="msg bot">Hi! This is a demo. Pick a question below to see a sample answer.</div></div>'
                f'<div class="chat-qs">{qs}</div><p class="chat-foot">Demo only: preset answers, no messages are sent.</p></div><button type="button" class="chat-toggle" aria-expanded="false" aria-controls="chat-panel">{ico("chat")}<span>Ask us<span class="chat-demo"> (demo chat)</span></span></button></div>')
    cfg = {'site': site['slug'], 'mode': lead_mode(site), 'endpoint': site['lead'].get('endpoint'),
           'events': site['lead'].get('events_endpoint'), 'minMs': site['lead'].get('min_ms', 2500),
           'thanks': site['lead'].get('thanks'), 'phone': PHONE, 'tel': TEL}
    extra = convert_extra_forms(site, site.get('extra_html', ''))
    # Preload the display font and the body text font, so the swap happens before first paint (no layout shift).
    pre = [site['fonts'][0][1]] + [f[1] for f in site['fonts'] if f[0] != site['fonts'][0][0]][:1]
    preload = ''.join(f'<link rel="preload" href="fonts/{p}.woff2" as="font" type="font/woff2" crossorigin>\n' for p in pre if os.path.exists(os.path.join(FONTS, p + '.woff2')))
    scripts = ''
    if site['lead'].get('turnstile_sitekey'):
        scripts += '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>\n'
    if site['lead'].get('cf_analytics_token'):
        scripts += f'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{{"token":"{E(site["lead"]["cf_analytics_token"])}"}}\'></script>\n'
    robots = '<meta name="robots" content="noindex">\n' if sample else ''
    # Share tags always; canonical, og:url and LocalBusiness data only for real client builds with a final URL.
    # Structured data uses only facts that are visible on the page (name, phone, address).
    seo = (f'<meta property="og:type" content="website">\n<meta property="og:title" content="{E(site["title"])}">\n'
           f'<meta property="og:description" content="{E(site["desc"])}">\n<meta name="twitter:card" content="summary_large_image">\n')
    if site.get('og_image'):
        seo += f'<meta property="og:image" content="{E(site["og_image"])}">\n'
    if site.get('url') and not sample:
        seo += f'<link rel="canonical" href="{E(site["url"])}">\n<meta property="og:url" content="{E(site["url"])}">\n'
        ct = site['contact']
        ld = {'@context': 'https://schema.org', '@type': 'LocalBusiness', 'name': site['name'], 'url': site['url']}
        if ct.get('tel'): ld['telephone'] = ct['tel']
        addr = [a for a in (ct.get('address') or []) if a]
        if addr: ld['address'] = {'@type': 'PostalAddress', 'streetAddress': addr[0], **({'addressLocality': addr[1]} if len(addr) > 1 else {})}
        seo += '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace('</', '<\\/') + '</script>\n'
    icon = E(site['mark'].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('#', '%23').replace(' aria-hidden="true"', ''))
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(site["title"])}</title>
<meta name="description" content="{E(site["desc"])}">
{robots}{seo}<meta name="theme-color" content="{c["brand"]}">
<link rel="icon" href="data:image/svg+xml,{icon}">
{preload}<link rel="stylesheet" href="style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
{head}
<main id="main">
{hero}
{services}
{work_html(site)}
{slider}
{stepsec}
{extra}
{hours}
{formsec}
</main>
{foot}
{chat}
{action_bar(site)}
<script type="application/json" id="site-cfg">{json.dumps(cfg)}</script>
<script src="{E(site.get("shared_path", "../_shared/"))}site.js" defer></script>
{scripts}</body>
</html>
'''
    return page, css


def gz(b):
    return len(gzip.compress(b, 9))


def build(slugs):
    os.makedirs(SHARED, exist_ok=True)
    shutil.copy(os.path.join(HERE, 'site.js'), os.path.join(SHARED, 'site.js'))
    h3d = os.path.join(HERE, 'hero3d', 'hero3d.js')
    if os.path.exists(h3d):
        shutil.copy(h3d, os.path.join(SHARED, 'hero3d.js'))
    shutil.copy(os.path.join(HERE, 'hero3d', 'three-LICENSE.txt'), os.path.join(SHARED, 'three-LICENSE.txt'))
    lic_map = json.load(open(os.path.join(FONTS, 'licences.json')))
    report = {}
    js = open(os.path.join(SHARED, 'site.js'), 'rb').read()
    for slug in slugs:
        site = load(slug)
        d = os.path.join(OUT, slug)
        if os.path.isdir(d):
            shutil.rmtree(d)
        os.makedirs(os.path.join(d, 'fonts'))
        page, css = render(site)
        open(os.path.join(d, 'index.html'), 'w').write(page)
        open(os.path.join(d, 'style.css'), 'w').write(css)
        fams, fontbytes = [], 0
        for fam, file, w in site['fonts']:
            src = os.path.join(FONTS, file + '.woff2')
            if os.path.exists(src):
                shutil.copy(src, os.path.join(d, 'fonts'))
                fontbytes += os.path.getsize(src)
            if fam not in fams:
                fams.append(fam)
        for fam in fams:
            shutil.copy(os.path.join(FONTS, f'OFL-{lic_map[fam]}.txt'), os.path.join(d, 'fonts'))
        lic = ['# Licences', '', '## Images', '', 'No photos or raster images. All visuals (hero art, work thumbnails, icons, logo mark) are hand-written inline SVG made for this page.',
               '', '## 3D hero', '', '`../_shared/hero3d.js` bundles three.js r170 (MIT, Copyright (c) 2010-2024 three.js authors; full text in `../_shared/three-LICENSE.txt`). It loads only on capable devices, once the hero is visible.',
               '', '## Fonts', '']
        for fam in fams:
            lic.append(f'- {fam}: SIL Open Font License 1.1 (fonts/OFL-{lic_map[fam]}.txt). Source: https://github.com/google/fonts/tree/main/ofl/{lic_map[fam]} (static instances subset to Latin, self-hosted).')
        open(os.path.join(d, 'LICENSES.md'), 'w').write('\n'.join(lic) + '\n')
        readme = [f'# {site["name"]} (sample)', '', f'Generated by `template/build.py` from `template/sites/{slug}.json`. Edit the config or the template and rebuild; do not edit these files by hand.', '',
                  'Fictional sample business. Names, prices, hours, phone numbers and the address are samples. The demo forms and demo chat send nothing.', '',
                  'Fonts: the `.woff2` files are binary and are added to `fonts/` by hand. Without them the page falls back to system fonts.']
        open(os.path.join(d, 'README.md'), 'w').write('\n'.join(readme) + '\n')
        ph, pc = page.encode(), css.encode()
        report[slug] = dict(html=len(ph), css=len(pc), js=len(js), fonts=fontbytes,
                            initial_raw=len(ph) + len(pc) + len(js) + fontbytes,
                            initial_gzip=gz(ph) + gz(pc) + gz(js) + fontbytes)
    print(json.dumps(report, indent=1))
    return report


if __name__ == '__main__':
    args = sys.argv[1:] or sorted(f[:-5] for f in os.listdir(os.path.join(HERE, 'sites')) if f.endswith('.json'))
    build(args)
