import sqlite3, json, re, colorsys, sys
DBS = sys.argv[1:-1]; OUT = sys.argv[-1]  # 여러 DB를 차례로 합쳐요: python3 gen_data.py 기본.db 추가.db js/data.js
DB = DBS[0]
c = sqlite3.connect(':memory:')
class Multi:
    """같은 구조의 DB 여러 개를 한 DB처럼 읽어요 (personal_colors는 첫 DB만)."""
    def __init__(self, paths): self.cs = [sqlite3.connect(f'file:{x}?mode=ro', uri=True) for x in paths]
    def execute(self, q):
        if 'personal_colors' in q: return self.cs[0].execute(q).fetchall()
        rows = []
        for cc in self.cs: rows += cc.execute(q).fetchall()
        return rows
c = Multi(DBS)

TONE_BG = {'PL':'#FFF2D9','PT':'#FFE3B8','PB':'#FFD49E','SL':'#FFE8EE','SC':'#FBD6E0','SM':'#E8D3D9',
           'AM':'#E6DDD2','AT':'#EEDCC4','AD':'#C2AE98','WB':'#E8BEDC','WC':'#CFA0C4','WD':'#8F6684'}
TONE_MAKEUP = {'PL':'#F7B9A0','PT':'#F59A7C','PB':'#F2735A','SL':'#F4B6C8','SC':'#E58AA8','SM':'#C98F9E',
               'AM':'#C99A84','AT':'#C76B4A','AD':'#8E4A3A','WB':'#E0407F','WC':'#B8336A','WD':'#7A2342'}
TONE_EN = {'PL':'Spring Light','PT':'Spring True','PB':'Spring Bright','SL':'Summer Light','SC':'Summer True',
           'SM':'Summer Mute','AM':'Autumn Mute','AT':'Autumn True','AD':'Autumn Deep','WB':'Winter Bright',
           'WC':'Winter True','WD':'Winter Deep'}

BASE = {
 '연핑크':'#F7C3CF','핑크':'#F2A0B6','코럴':'#F4876F','코랄':'#F4876F','로즈':'#D7707F','장미':'#D7707F','로지':'#D98A92',
 '장밋빛':'#D7707F','피치':'#F7AE8D','복숭아':'#F6AA90','살구':'#F5A97F','베이지':'#D8BFA4','브라운':'#8E5E45','갈색':'#8E5E45',
 '음영':'#9A7462','누드':'#D2A28E','누디':'#D2A28E','모브':'#B98592','베리':'#A8385A','레드':'#CC2E3A','무화과':'#9E5470',
 '딸기':'#E8506A','라벤더':'#BBA3D6','라일락':'#C7A6D4','퍼플':'#8D5FA0','연보라':'#C6B0DE','보라':'#A788C2','포도':'#6E3E6E',
 '그레이프':'#6E3E6E','타로':'#B69AB6','코코아':'#7B5444','라떼':'#B98E72','밀크티':'#C6A08A','모카':'#8A644F',
 '초콜릿':'#5A3A2C','시나몬':'#A0583A','브릭':'#A84A3A','테라코타':'#B5603F','체리':'#B3243F','플럼':'#7F3456',
 '자두':'#8A3A62','버건디':'#7A2333','와인':'#7A2333','블러드':'#7A1E2A','토프':'#8E7F78','그레이':'#A3A0A2','회색':'#A3A0A2',
 '애쉬':'#A7A2A4','블랙':'#2B2828','카키':'#7E7A52','올리브':'#7A7A48','오렌지':'#F08A4B','옐로':'#F2D27A','노란':'#F2D27A',
 '골드':'#D2AA5C','실버':'#C4C4CC','샴페인':'#E9D3AE','바닐라':'#F1E0C2','크림':'#F3E6D0','아이보리':'#F3EBDD','흰':'#F5F1EE',
 '화이트':'#F5F1EE','오트':'#DCC8A8','샌드':'#D6BE9A','모래빛':'#D6BE9A','도토리':'#8A5A3A','피넛':'#B07C55','너트':'#B07C55',
 '헤이즐':'#A8724C','아몬드':'#B88560','진저':'#A86440','토스트':'#C58A5A','노릇한':'#C99057','약과':'#B5703F','팥':'#9A4F55',
 '살몬':'#F08F7C','구아바':'#F07C7C','리치':'#F3B9B9','파파야':'#F49A6E','망고':'#F6B45A','멜론':'#F4B49A','유자':'#F4D35E',
 '바나나':'#F5E08A','사과':'#E04A4A','애플':'#E04A4A','마젠타':'#C2337E','푸시아':'#D03B8C','캔디':'#F27BA8','매화':'#E69AB0',
 '꽃잎':'#F3B6C3','노을빛':'#F08A6E','셸':'#F3C9B8','네이비':'#2E3A5C','블루':'#6C8CC8','라임':'#C8E06A','칠리':'#B53A2A',
 '선탠':'#B67B57','태닝':'#B67B57','MLBB':'#C98A8A','코튼':'#F6E3E6','요거트':'#F7E8EA','두유':'#EFE3CF','곡물':'#CDB08A',
 '오키드':'#C779B5','민트 그린':'#BFE6CC','민트':'#BFE6CC','그린':'#B5DDB0','밀크':'#F4EEE8','우유':'#F4EEE8','카라멜':'#B87A45','캐러멜':'#B87A45'}
LIGHT = ['밝은','밝고','뽀얀','뽀얗고','연한','연하고','옅고','여리게','파스텔','우윳빛','밀키','베이비','라이트','톤업','투명한','은은한','화사한','화사하고']
DEEP = ['깊은','깊고','짙은','짙고','어두운','어둡고','진한','딥','다크','농도','그윽한','깊이']
MUTED = ['차분한','차분하고','저채도','채도가 낮은','채도를 낮춘','채도를 낮','뮤트','회기','더스티','탁기','스모키','회색기','소프트','더스키']
VIVID = ['선명한','선명하고','또렷한','쨍한','쨍하고','고채도','생기','청량한','비비드']
WARM = ['웜','따뜻한','따뜻하고','노란','옐로','노릇']
COOL = ['쿨','푸른','차가운','차갑고','블루','찬 ']

keys = sorted(BASE, key=len, reverse=True)
def hx(h):
    h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def tohex(rgb): return '#'+''.join(f'{max(0,min(255,round(v*255))):02X}' for v in rgb)
def mix(a,b,t=.5):
    A,B=hx(a),hx(b); return tohex(tuple(A[i]*(1-t)+B[i]*t for i in range(3)))
def adjust(h, light=0, sat=0, hue=0):
    r,g,b=hx(h); H,L,S=colorsys.rgb_to_hls(r,g,b)
    if light>0: L=L+(1-L)*light
    elif light<0: L=L*(1+light)
    if sat>0: S=S+(1-S)*sat
    elif sat<0: S=S*(1+sat)
    H=(H+hue/360)%1
    return tohex(colorsys.hls_to_rgb(H,L,S))
def find_colors(text):
    out=[]; i=0; t=text or ''
    while i<len(t):
        for k in keys:
            if t.startswith(k,i):
                out.append((i,k)); i+=len(k)-1; break
        i+=1
    return out
def has(t, words): return sum(1 for w in words if w in t)
def warmcool_shift(h, t):
    # move hue slightly toward orange (warm) or magenta (cool)
    w,cl=has(t,WARM),has(t,COOL)
    if w>cl: return adjust(h,hue=-6 if hx(h)[0]>hx(h)[2] else 0)
    if cl>w: return adjust(h,hue=6)
    return h
def modify(h, t):
    if has(t,LIGHT): h=adjust(h,light=.22)
    if has(t,DEEP): h=adjust(h,light=-.22)
    if has(t,MUTED): h=adjust(h,sat=-.32)
    if has(t,VIVID): h=adjust(h,sat=.18)
    return warmcool_shift(h,t)
def shade_colors(note, tone, cat):
    t=note or ''; found=find_colors(t)
    if not found:
        base=TONE_MAKEUP.get(tone,'#E8A0B0')
        if cat=='팔레트': return [adjust(adjust(base,light=.45),sat=-.1), base, adjust(adjust(base,light=-.3),sat=-.3)], 'tone'
        return [base], 'tone'
    if cat=='팔레트':
        cols=[]
        for _,k in found:
            col=modify(BASE[k],t)
            if col not in cols: cols.append(col)
        if len(cols)==1:
            cols=[adjust(adjust(cols[0],light=.45),sat=-.1), cols[0], adjust(adjust(cols[0],light=-.3),sat=-.3)]
        elif len(cols)==2:
            cols=[adjust(adjust(cols[0],light=.4),sat=-.1), cols[0], cols[1]]
        return cols[:4], 'note'
    # single color products: blend adjacent words like "딸기 핑크"
    (p1,k1)=found[0]; col=BASE[k1]
    if len(found)>1:
        (p2,k2)=found[1]; between=t[p1+len(k1):p2]
        if between.strip()=='' and k2!='음영': col=mix(BASE[k1],BASE[k2],.65)
    return [modify(col,t)], 'note'

tones=[dict(id=r[0],name=r[1],season=r[2],undertone=r[3],subtype=r[4],guide=r[5],order=r[6],bg=TONE_BG[r[0]],mk=TONE_MAKEUP[r[0]],en=TONE_EN[r[0]])
       for r in c.execute('select tone_id,tone_name,season,undertone,subtype,guide,display_order from personal_colors order by display_order')]
BR_EN={'홀리카홀리카':['holika holika','holikaholika','holika'],'클리오':['clio'],'웨이크메이크':['wakemake','wake make'],
       '투에이엔':['2an','two an'],'네이밍':['naming'],'롬앤':['rom&nd','romand','rom nd','rom&'],'릴리바이레드':['lilybyred','lily by red'],
       '페리페라':['peripera'],'얼터너티브스테레오':['alternative stereo','alternativestereo'],'컬러그램':['colorgram','color gram'],
       '투쿨포스쿨':['too cool for school','toocoolforschool','tcfs'],'하트퍼센트':['heart percent','heartpercent'],'바닐라코':['banila co','banilaco','banila']}
PR_EN={'hol':['my fave mood eye palette','mood eye palette'],'cli':['pro eye palette air','pro eye palette'],
       'wak':['soft blurring eye palette','blurring eye palette'],'two':['better me eye palette','eye palette'],
       'nam':['fluffy powder blush','fluffy powder blusher'],'rb':['better than cheek'],'lil':['luv beam cheek balm','love beam cheek balm','cheek balm'],
       'sun':['pure blushed sunshine cheek','sunshine cheek'],'glow':['mood glowy tint','glowy tint'],'alt':['lip potion caramel glaze','caramel glaze','lip potion'],
       'roj':['juicy lasting tint'],'col':['nudy blur tint','nudy blur'],
       'tcfs':['protage pencil','protage'],'heart':['dote on mood lip pencil','dote on mood','lip pencil'],'banila':['smudging lip pencil','smudging lip','lip pencil']}
ICON={'팔레트':'palette','블러셔':'blush','립':'tube','애교살 펜슬':'aegyo','립펜슬':'lippencil'}
products=[]
for r in c.execute('select p.product_id,p.category,p.brand,p.product_name,p.scope_note,p.display_order,s.url,s.title from products p left join sources s on s.source_id=p.product_source_id order by p.display_order'):
    pid,cat,br,name,scope,order,url,stitle=r
    icon='pot' if pid=='lil' else ICON[cat]
    products.append(dict(id=pid,cat=cat,brand=br,name=name,scope=scope,order=order,icon=icon,brandEn=BR_EN.get(br,[]),nameEn=PR_EN.get(pid,[]),src=url,srcTitle=stitle))
for i,pr in enumerate(products): pr['order']=i+1  # DB마다 1부터 시작하는 순서를 이어 붙임
pcat={p['id']:p['cat'] for p in products}
aliases={}
for sid,a in c.execute('select shade_id,alias from shade_aliases'): aliases.setdefault(sid,[]).append(a)
ssrc={}
for sid,src in c.execute('select shade_id,source_id from shade_sources'): ssrc.setdefault(sid,[]).append(src)
sources={r[0]:dict(t=r[1],u=r[2],d=r[3]) for r in c.execute('select source_id,title,url,checked_on from sources')}
shades=[]; stat={'tone':0,'note':0}
for r in c.execute('select shade_id,product_id,shade_no,shade_name,edition,primary_tone_id,secondary_tone_id,color_note,brand_tone,classification_basis,classification_status from shades order by product_id, rowid'):
    sid,pid,no,name,ed,t1,t2,note,bt,basis,st=r
    cols,how=shade_colors(note,t1,pcat[pid]); stat[how]+=1
    shades.append(dict(id=sid,p=pid,no=no,name=name,ed=ed,t1=t1,t2=t2,note=note,bt=bt,basis=basis,st=st,c=cols,cb=how,al=aliases.get(sid,[]),src=ssrc.get(sid,[])))
notes=[dict(k=k,v=v) for k,v in c.execute('select * from db_notes')]
data=dict(checked='2026-12-16',tones=tones,products=products,shades=shades,sources=sources,notes=notes)
js='/* 온톤 화장품 DB (OnTone_Cosmetics.db + OnTone_Pencils.db에서 자동 변환, 참고색은 색 설명 기반 추정) */\nwindow.ONTONE_DATA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'
open(OUT,'w',encoding='utf-8').write(js)
print('shades',len(shades),'products',len(products),'sources',len(sources),stat,'bytes',len(js.encode()))
import random; random.seed(3)
for s in random.sample(shades,14): print(s['id'],s['note'],'->',s['c'])
