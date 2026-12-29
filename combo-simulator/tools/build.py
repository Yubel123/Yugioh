"""Rebuild the simulator's decks.json, cards.json and img/ from a Dueling Nexus scan.

Input: tools/nexus_scan.json  {"decks": {deck_id: {name, editor, main:[ids], extra:[ids], side:[ids]}}}
Card names come from db.ygoprodeck.com; an unknown id is usually an alternate artwork, so id-1 and id+1 are tried.
Prints what changed per deck compared with the current decks.json.
"""
import json, os, subprocess, sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php?id='


def curl_json(url):
    out = subprocess.run(['curl', '-s', url], capture_output=True, text=True).stdout
    try:
        return json.loads(out)
    except ValueError:
        return {}


TOKENS = [20001444]  # Swordsoul Token: created by effects, facts are in index.html (TOKENS)
MANUAL = json.load(open(os.path.join(HERE, 'manual_cards.json'))) if os.path.exists(os.path.join(HERE, 'manual_cards.json')) else {}


def lookup(ids):
    """Return {nexus_id: card} for every id, trying alternate-art neighbours for unknown ones."""
    found = {}
    for nid in set(ids):
        m = MANUAL.get(nid)
        if m and 'alias' not in m:
            found[nid] = m
    aliases = {nid: MANUAL[nid]['alias'] for nid in set(ids) if 'alias' in MANUAL.get(nid, {})}
    todo = sorted((set(ids) - set(found) - set(aliases)) | set(aliases.values()))
    for i in range(0, len(todo), 40):
        for c in curl_json(API + ','.join(todo[i:i + 40])).get('data', []):
            for img in c.get('card_images', [{'id': c['id']}]):
                if str(img['id']) in todo:
                    found[str(img['id'])] = c
            found.setdefault(str(c['id']), c)
    for nid, a in aliases.items():
        found[nid] = found[a]
    for nid in todo:
        if nid in found:
            continue
        for alt in (int(nid), int(nid) - 1, int(nid) + 1):  # the id itself first: the database may redirect a pre-release id
            c = curl_json(API + str(alt)).get('data')
            if c:
                found[nid] = c[0]
                if alt != int(nid):
                    print(f'  {nid}: alternate artwork of {c[0]["name"]} ({alt})')
                break
        else:
            sys.exit(f'Unknown card id {nid}')
    return found


def counted(ids, cards):
    order, cnt = [], Counter()
    for i in ids:
        n = cards[i]['name']
        if n not in cnt:
            order.append(n)
        cnt[n] += 1
    return [[n, cnt[n]] for n in order]


def slim(c):
    keep = ['id', 'type', 'frameType', 'attribute', 'race', 'level', 'linkval', 'linkmarkers', 'atk', 'def', 'desc', 'scale']
    out = {k: c[k] for k in keep if k in c}
    ban = c.get('banlist_info', {}).get('ban_tcg')
    if ban:
        out['ban'] = ban
    return out


def main():
    scan = json.load(open(os.path.join(HERE, 'nexus_scan.json')))['decks']
    allids = [i for d in scan.values() for k in ('main', 'extra', 'side') for i in d[k]]
    cards = lookup(allids)
    old = {d['id']: d for d in json.load(open(os.path.join(ROOT, 'decks.json')))} if os.path.exists(os.path.join(ROOT, 'decks.json')) else {}
    decks = []
    for did, d in scan.items():
        nd = {'id': did, 'name': d['name'], **{k: counted(d[k], cards) for k in ('main', 'extra', 'side')}}
        decks.append(nd)
        if did not in old:
            print(f'{d["name"]}: neu ({len(d["main"])}/{len(d["extra"])}/{len(d["side"])})')
            continue
        for k in ('main', 'extra', 'side'):
            a, b = dict(map(tuple, old[did][k])), dict(map(tuple, nd[k]))
            diff = [f'{n} {a.get(n, 0)}→{b.get(n, 0)}' for n in sorted(set(a) | set(b)) if a.get(n, 0) != b.get(n, 0)]
            if diff:
                print(f'{d["name"]} {k}: ' + '; '.join(diff))
    json.dump(decks, open(os.path.join(ROOT, 'decks.json'), 'w'), ensure_ascii=False)
    byname = {c['name']: slim(c) for c in cards.values()}
    json.dump(byname, open(os.path.join(ROOT, 'cards.json'), 'w'), ensure_ascii=False)
    os.makedirs(os.path.join(ROOT, 'img'), exist_ok=True)
    for c in [*byname.values(), *({'id': i} for i in TOKENS)]:
        p = os.path.join(ROOT, 'img', f'{c["id"]}.jpg')
        if not os.path.exists(p):
            subprocess.run(['curl', '-s', '-o', p, f'https://images.ygoprodeck.com/images/cards_small/{c["id"]}.jpg'])
            if open(p, 'rb').read(2) != b'\xff\xd8':
                os.remove(p)  # no image for this card (e.g. a pre-release card)
    print(f'{len(decks)} Decks, {len(byname)} Karten')


if __name__ == '__main__':
    main()
