import json,os,html
src=open('/tmp/s/build.py',encoding='utf-8').read()
exec(src[:src.index("page=f'''<!DOCTYPE")])
def A(l): return " · ".join(f'<a href="{E(u)}">{E(n)}</a>' for n,u in l)
CR=[("Địa hình trũng, nước",20,"Bản ghi: công viên trũng, gần đây có ngập. Báo Lâm Đồng 19.10.2026: phải nghiên cứu cao độ nền, mực nước, thoát nước."),
("Công viên công cộng giữa trung tâm",20,"Bản ghi: gần, dễ tiếp cận, điểm vào hành trình. Báo: điểm nhấn không gian công cộng, kinh tế đêm, xem xét đường đi bộ."),
("Hòa cảnh quan hồ Xuân Hương",15,"Bản ghi: cảnh quan, sương, thông là gốc của Đà Lạt. Báo: rà chỉ tiêu mật độ, tầng cao, hài hòa cảnh quan."),
("Cộng đồng tại chỗ",15,"Bản ghi: ấp Ánh Sáng, khu kế bên bị quy hoạch treo nhiều năm; người dân cùng làm với nghệ sĩ."),
("Lưu giữ, nghiên cứu, sáng tác, biểu diễn",15,"Bản ghi: lưu trữ, trưng bày, nghiên cứu, sáng tác, biểu diễn; thiên về trung tâm hơn bảo tàng."),
("Lưu trú và giao lưu chéo",15,"Bản ghi: nghệ sĩ trẻ ở vài tuần đến vài tháng; cái họ cần nhất là giao lưu, “thụ phấn chéo”.")]
D={p["id"]:p for p in P}
# id: scores, keep, liên hệ khu đất
S={"treasure":([3,4,4,5,4,5],"Giữ","Làm việc với địa hình dốc ven sông và giữ cư dân cũ ở cùng nghệ sĩ: gần nhất với chuyện ấp Ánh Sáng."),
"zku":([2,5,4,4,4,5],"Giữ","Trung tâm nghệ thuật có lưu trú nằm giữa công viên đô thị, mở cho khu phố. Gần nhất về loại khu đất."),
"thread":([5,3,4,5,4,3],"Giữ","Mái che kiêm hứng nước, dân làng cùng dùng: gợi ý cách biến nước thành lý do của hình khối."),
"sesc":([2,5,2,4,3,1],"Giữ","Học phần công cộng dùng hằng ngày. Không có lưu trú."),
"acac":([3,2,5,3,3,4],"Giữ","Học cách giấu khối theo địa hình, tách ở, làm, trưng bày."),
"rimbun":([2,2,5,3,4,5],"Giữ","Cụm công trình phân tán trong vườn bản địa, có ngày mở cửa cho công chúng, gallery ngầm đáng đối chiếu với ý tầng ngầm của khu đất."),
"temi":([2,4,3,3,3,4],"Cân nhắc","Cơ sở công cộng cũ cạnh công viên đồi, dùng nghệ thuật vực dậy khu trung tâm cũ. Rất hợp đề nhưng còn ít tư liệu kiến trúc."),
"fogo":([3,1,5,5,3,3],"Cân nhắc","Mạnh về bản địa và cộng đồng, nhưng là đảo thưa dân, khác công viên trung tâm."),
"headlands":([2,2,4,3,3,5],"Cân nhắc","Nghệ sĩ tham gia cải tạo nhà cũ thành campus. Hữu ích nếu giữ lại công trình hiện hữu."),
"sanskriti":([4,2,4,3,4,4],"Giữ","Làng sáng tạo quanh sân vườn, quy mô nhỏ."),
"muong":([4,2,4,4,5,3],"Giữ","Dẫn chứng trong nước về lưu giữ văn hóa và mời nghệ sĩ đến ở."),
"montalvo":([2,3,4,3,3,5],"Cân nhắc","Tham khảo tốt cho studio theo từng loại hình nghệ thuật trên sườn đồi."),
"wabi":([2,1,5,4,3,4],"Giữ","Giữ vì bố cục một trục và tách công cộng, riêng tư rất rõ; bối cảnh ven biển nông thôn nên tụt hạng."),
"arq":([1,3,3,3,5,3],"Giữ","Giữ làm mẫu bộ công năng của một trung tâm."),
"djerassi":([2,1,5,1,3,5],"Cân nhắc","Studio theo loại hình giữa thiên nhiên; xa đô thị."),
"bemis":([1,3,1,3,4,4],"Cân nhắc","Bộ xưởng lớn và studio ở kèm làm; kiến trúc kho đô thị ít liên quan."),
"velaz":([1,2,3,1,5,4],"Cân nhắc","Mẫu ghép nghiên cứu học thuật với sáng tác; hình thức cổ điển ít liên quan."),
"kujoyama":([2,1,4,2,2,5],"Bỏ","Chỗ ở kiêm xưởng hay, nhưng khép kín, ít gắn công cộng."),
"flein":([3,1,5,2,1,3],"Bỏ","Cụm cabin trên đảo, quy mô rất nhỏ."),
"serrat":([1,1,3,3,3,4],"Bỏ","Nhà nông thôn cải tạo, ít bài học cho công viên đô thị."),
"civitella":([1,1,4,2,3,4],"Bỏ","Lâu đài nông thôn, khó chuyển hóa sang Đà Lạt."),
"fabrica":([3,1,4,1,3,2],"Cân nhắc","Chỉ lấy một ý: quảng trường đào chìm, hợp để nghĩ về đất trũng."),
"afarm":([1,2,1,3,3,4],"Bỏ","Chương trình đáng ghi nhận, kiến trúc ít để học."),
"vudan":([1,3,1,3,3,1],"Bỏ","Chưa xác nhận được phần lưu trú.")}
g={n:(c,d,v,l) for n,c,d,v,l in G}
def old(name):
    c,d,v,l=g[name]; return (name,c,d,v,l)
X={"zku":("ZK/U – Center for Art and Urbanistics","Đức · mở cửa 2012","Ga hàng hóa cũ ở Moabit, Berlin, nằm trong công viên Stadtgarten. Khoảng 15 nghệ sĩ và nhà nghiên cứu đô thị sống và làm việc; có triển lãm, hội thảo, chợ khu phố. Phần mở rộng của Peter Grundmann Architekten thêm một tầng trên nhà kho để không lấn công viên.","Khớp, bổ sung được KTS (ChatGPT ghi chưa rõ). “14 căn hộ 32–53 m²” chưa thấy nguồn.",[("ZK/U","https://www.zku-berlin.org/timeline/zku-center-for-art-and-urbanistics/"),("Divisare","https://produzione.divisare.com/projects/539537-peter-grundmann-yizhi-wang-zk-u-center-for-art-and-urbanistics"),("ArchDaily","https://www.archdaily.com/1034129/center-for-art-and-urbanistics-peter-grundmann-architekten")]),
"rimbun":("Rimbun Dahan","Malaysia · nhà chính 1991","Khuôn viên 14 acres ngoài Kuala Lumpur, nhà của KTS Hijjas Kasturi. Nhà chính theo tinh thần nhà sàn Malay, hai nhà gỗ Malay đầu thế kỷ 20 được phục dựng, studio nghệ sĩ, studio múa, thư viện, gallery ngầm, vườn cây bản địa. Có ngày mở cửa miễn phí.","Khớp phần lớn. Số “6 studio” chưa thống nhất giữa các nguồn.",[("Rimbun Dahan","https://rimbundahan.org/about/"),("Kiến trúc","https://rimbundahan.org/?p=12"),("TransArtists","https://transartists.org/air/rimbun-dahan")]),
"temi":("Artist Residency TEMI","Hàn Quốc · Daejeon","Lập trên chỗ thư viện Temi cũ, một bên công viên Temi, do chính quyền Daejeon làm để vực dậy khu trung tâm cũ bằng văn hóa; dành cho nghệ sĩ thị giác.","Khớp ý chính; mở 3.2014 đã kiểm được (K-ArtNow). Số tầng và danh sách phòng chưa kiểm.",[("TransArtists","https://transartists.org/air/artist-residency-temi"),("K-ArtNow","https://k-artnow.com/artist-residencies-outside-seoul-creative-spaces-for-young-artists/2/")]),
"headlands":("Headlands Center for the Arts","Mỹ · từ 1984","Cụm 9 nhà quân sự năm 1907 ở Fort Barry; nghệ sĩ như David Ireland, Ann Hamilton được giao cải tạo không gian. Gần 40 studio, nhà ở chung, không gian biểu diễn.","Khớp. “Xưởng gỗ” chưa thấy nguồn.",[("Headlands","https://www.headlands.org/about/"),("The Art Newspaper","https://www.theartnewspaper.com/2017/08/30/artists-lead-preservation-efforts-at-california-arts-centre"),("Wikipedia","https://en.wikipedia.org/wiki/Headlands_Center_for_the_Arts")]),
"montalvo":("Lucas Artists Residency – Montalvo","Mỹ · 2004","10 studio ở kèm làm, mỗi studio cho một loại hình, do 6 nhóm KTS và nghệ sĩ thiết kế, cùng một nhà sinh hoạt chung; Don Stastny là KTS trưởng. Nằm trên sườn đồi cạnh rừng.","Khớp.",[("Montalvo","https://montalvoarts.org/experience/lucas-artists-residency-program/facility/"),("TransArtists","https://transartists.org/air/montalvo-arts-center")]),
"djerassi":("Djerassi Resident Artists Program","Mỹ · chương trình từ 1979","Trại chăn nuôi 583 acres. Chuồng bò 12 cạnh (khoảng 1965) thành 3 xưởng mỹ thuật, studio múa, phòng tối, studio nhạc; 4 studio ở kèm làm (khoảng 2012).","Sửa: 1965 là năm của chuồng trại, chương trình lập 1979.",[("Djerassi","https://djerassi.org/about/facilities/"),("Wikipedia","https://en.wikipedia.org/wiki/Djerassi_Artists_Residency")]),
"bemis":("Bemis Center for Contemporary Arts","Mỹ · 1981","Kho công nghiệp cũ ở phố cổ Omaha. 12 studio ở kèm làm có bếp và phòng tắm; xưởng điêu khắc, gốm khoảng 9.000 sq ft; phòng thu âm; thư viện.","Khớp phần lớn. “Xưởng kim loại” chưa thấy ghi riêng.",[("Bemis","https://www.bemiscenter.org/residency/artists-in-residence"),("TransArtists","https://www.transartists.org/en/node/1129")]),
"velaz":("Casa de Velázquez","Tây Ban Nha · 1928, dựng lại 1959","Thiết chế của Pháp ở khu đại học Madrid trên đất 20.000 m², đón cả nghệ sĩ và nhà nghiên cứu; bị phá thời nội chiến, trở lại năm 1959.","Khớp. “33 phòng, 17 studio” và tên KTS chưa kiểm được.",[("Casa de Velázquez","https://www.casadevelazquez.org/en/la-casa/our-history"),("esMadrid","https://www.esmadrid.com/en/node/100661")]),
"serrat":("Can Serrat","Tây Ban Nha · từ 1989","Nhà nông trại Catalonia hơn 200 năm, khoảng 1.187 m², dưới chân núi Montserrat. Hầm rượu cũ 260 m² thành xưởng đa năng in ấn và trình diễn; thêm studio dùng chung.","Khớp phần lớn. Sân khấu ngoài trời chưa kiểm được.",[("TransArtists","https://transartists.org/air/can-serrat-art-residency"),("Đài Loan AIR","https://artres.moc.gov.tw/en/database/content/8157affa49bc4e31bea0663ac91906b3")]),
"civitella":("Civitella Ranieri","Ý · residency từ 1995","Lâu đài thế kỷ 15 ở Umbria; mỗi đợt 6 tuần có 12–15 người, phòng riêng và studio dùng 24 giờ; thư viện hơn 7.000 đầu sách.","Khớp.",[("Civitella","https://civitella.org/about/"),("Thư viện","https://civitella.org/place-library"),("TransArtists","https://transartists.org/air/civitella-ranieri-center")]),
"sanskriti":old("Sanskriti Kendra"),"kujoyama":old("Villa Kujoyama"),"flein":old("Fordypningsrommet Fleinvær"),"fabrica":old("Fabrica Benetton"),"afarm":old("A. Farm"),"vudan":old("Bảo tàng Vũ Dân Tân")}
oldrank={r[0]:i for i,r in enumerate(R,1)}
oldname={"treasure":"Treasure Hill","wabi":"Casa Wabi","fogo":"Fogo Island Studios","acac":"ACAC Aomori","thread":"Thread","arq":"Arquipélago","muong":"Không gian Văn hóa Mường","sesc":"SESC Pompéia","sanskriti":"Sanskriti Kendra","kujoyama":"Villa Kujoyama","flein":"Fordypningsrommet Fleinvær","fabrica":"Fabrica Benetton","afarm":"A. Farm","vudan":"Bảo tàng Vũ Dân Tân"}
def name(k): return D[k]["ten"].split(" (")[0] if k in D else X[k][0]
def sc(k): return sum(a*c[1] for a,c in zip(S[k][0],CR))/100
order=sorted(S,key=lambda k:(-round(sc(k),4),[-x for x in S[k][0]]))
def tier(i): return "t1" if i==1 else "t5" if i<=5 else "t10" if i<=10 else "tx"
KC={"Giữ":"k1","Cân nhắc":"k2","Bỏ":"k3"}
bars='';body=''
for i,k in enumerate(order,1):
    keep=S[k][1];v=sc(k)
    bars+=f'<a class="bar {tier(i)}" href="#{k}"><span class="rk">{i}</span><span class="nm">{E(name(k))} <em class="kp {KC[keep]}">{keep}</em></span><span class="tr"><i style="width:{v/5*100:.0f}%"></i></span><span class="vl">{v:.2f}</span></a>'
    if i in(1,5,10): bars+=f'<div class="cut">hết Top {i}</div>'
    o=oldrank.get(oldname.get(k,''),'mới')
    body+=f'<tr><td>{i}</td><th><a href="#{k}">{E(name(k))}</a></th>'+''.join(f'<td class="c s{x}">{x}</td>' for x in S[k][0])+f'<td><b>{v:.2f}</b></td><td class="c">{o}</td></tr>'
exec(open('/home/claude/s2/extra.py',encoding='utf-8').read())
def card(i,k):
    sc_,keep,lh=S[k]
    badge=f'<div class="rank"><b>Hạng {i}</b><span>{sc(k):.2f}/5</span><em class="kp {KC[keep]}">{keep}</em></div>'
    note=f'<div class="cl"><em>Liên hệ công viên Ánh Sáng (Claude tự suy luận)</em><p>{E(lh)}</p></div>'+sct(k)+drw(k)
    if k in D:
        h=sec(i,D[k]); h=h.replace(f'id="{k}"',f'id="{k}" class="pj"',1)
        a=h.index('<div class="num">');b=h.index('<h2>')
        return h[:a]+badge+f'<div class="num">{E(D[k]["nuoc"])}</div>'+h[b:].replace('<h3>Khối công năng</h3>',SK.get(k,'')+art(k)+note+'<h3>Khối công năng</h3>')
    n,c,d,vf,l=X[k]
    return f'<section id="{k}" class="pj">{badge}<div class="num">{E(c)}</div><h2>{E(n)}</h2>{fig(k)}<p>{E(d)}</p>{SK.get(k,"")}{art(k)}<p><b>Đối chiếu gợi ý ChatGPT:</b> {E(vf)}</p>{note}<p class="src">Nguồn: {A(l)}</p></section>'
cards=''
heads={1:"TOP 1",2:"TOP 2 – 5",6:"TOP 6 – 10",11:"Ngoài Top 10"}
for i,k in enumerate(order,1):
    if i in heads: cards+=f'<h1 class="tierh">{heads[i]}</h1>'
    cards+=card(i,k)
crit=''.join(f'<tr><th>{E(a)}</th><td>{w}%</td><td>{E(c)}</td></tr>' for a,w,c in CR)
site=f'''<section id="khudat"><h2>Khu đất đang định hướng: công viên Ánh Sáng</h2>
<div class="two"><div><h3>Chị Hương Phan nói (bản ghi 29.11)</h3><ul><li>Gần đồi Cù, hồ Xuân Hương; dễ tiếp cận, là điểm vào hành trình du lịch.</li><li>Đất hơi trũng, người dân ít để ý; gần đây có ngập, có rác.</li><li>Trước 1975 cư dân ấp Ánh Sáng trồng trọt ở khu này.</li><li>Khu đất kế bên bị quy hoạch treo nhiều năm, đời sống người dân sập xệ.</li></ul></div>
<div><h3>Tin quy hoạch mới tra được</h3><ul><li>10.2026: phương án còn đang nghiên cứu, gồm mặt nước, cây xanh, công trình điểm nhấn; đề xuất tầng ngầm cho dịch vụ, chợ đêm, bãi xe; ý tưởng tháp ánh sáng. <a href="https://baolamdong.vn/quy-hoach-cong-vien-anh-sang-thanh-diem-nhan-canh-quan-cua-da-lat-470152.html">Báo Lâm Đồng</a></li><li>Nằm gần cầu Ông Đạo, cạnh chợ đêm. <a href="https://baovanhoa.vn/du-lich/cong-vien-anh-sang-da-lat-them-ha-tang-cho-du-lich-dem-277455.html">Báo Văn Hóa</a></li><li>Một nguồn nêu phạm vi quy hoạch 10,31 ha, gồm 1,69 ha trung tâm thương mại Ánh Sáng; cần đối chiếu hồ sơ chính thức. <a href="https://vtcnews.vn/lam-dong-trien-khai-xay-dung-cong-vien-anh-sang-ar990369.html">VTC News</a></li></ul></div></div>
{RUBRIC}</section>'''
head=''.join(f'<th>{E(a)}<br><small>{w}%</small></th>' for a,w,c in CR)
rankh=f'''<section id="xephang"><h2>Xếp hạng theo khu đất</h2><p><small>Cách tính và ý nghĩa từng mức điểm: xem mục <a href="#thangdiem">Thang điểm</a> ngay trên. Điểm 1–5 do Claude chấm. Bằng điểm thì xếp trước nơi mạnh hơn về địa hình, nước. Hạng 5–11 chỉ cách nhau 0,2 điểm, đổi trọng số có thể đổi thứ tự. Công trình ít tư liệu thì điểm kém chắc hơn.</small></p><div class="bars">{bars}</div><details><summary>Mở bảng điểm chi tiết và so với hạng theo tiêu chí cũ</summary><div class="scroll"><table><tr><th>Hạng</th><th>Công trình</th>{head}<th>Tổng</th><th>Hạng cũ</th></tr>{body}</table></div></details></section>'''
def tb(h,rows): return '<div class="scroll"><table><tr>'+''.join(f'<th>{E(x)}</th>' for x in h)+'</tr>'+''.join('<tr><th>'+E(r[0])+'</th>'+''.join(f'<td>{E(x)}</td>' for x in r[1:])+'</tr>' for r in rows)+'</table></div>'
lang=f'''<section id="langnghesi"><h2>Làng nghệ sĩ: Carmel (California) và Montmartre (Pháp)</h2><p><small>Đây là hai khu định cư của nghệ sĩ, không phải một công trình, nên không chấm chung bảng.</small></p>{fig("carmel")}
<div class="two"><div><h3>Carmel-by-the-Sea</h3><p>Công ty phát triển Carmel lập 1902; sau động đất San Francisco 1906 nghệ sĩ, nhà văn đổ về. Nhà nhỏ nằm xen dưới tán thông, phố chính chỉ cho cửa hiệu nhỏ. Có Forest Theater ngoài trời trong rừng và Carmel Art Association giữ nhịp cộng đồng. Năm 1922 lập ủy ban quy hoạch để chống thương mại hóa quá mức.</p><p class="src">Nguồn: {A([("TFAOI – lịch sử","https://tfaoi.org/aa/5aa/5aa300.htm"),("Carmel – artist colony","https://www.carmelcalifornia.com/artist-colony"),("Niên biểu","https://en.wikipedia.com/wiki/Timeline_of_Carmel-by-the-Sea,_California")])}</p></div>
<div><h3>Montmartre</h3><p>Khu đồi nhìn xuống Paris; giá thuê rẻ và không khí làng kéo nghệ sĩ trẻ tới. Xưởng ở chung Bateau-Lavoir từng có Picasso, Modigliani. Khi Thế chiến I nổ ra, phần lớn nghệ sĩ rời sang Montparnasse. Đến 2018, du lịch đại trà đẩy giá thuê lên, nhiều tiệm phục vụ cư dân biến mất.</p><p class="src">Nguồn: {A([("Bateau-Lavoir","https://www.travelfranceonline.com/bateau-lavoir-in-montmartre/"),("Sortiraparis","https://www.sortiraparis.com/en/what-to-visit-in-paris/history-heritage/articles/332833-histoire-bateau-lavoir-cite-artistes-montmartre-paris-18"),("AFP qua phys.org","https://phys.org/news/2018-10-mass-tourism-montmartre-soul.pdf"),("Ảnh và niên biểu","https://www.flickr.com/photos/155702351@N02/53979989800")])}</p></div></div>
<h3>So với Đà Lạt (Claude tự suy luận)</h3>{tb(["Câu hỏi","Carmel","Montmartre","Gợi ý cho Đà Lạt"],[["Vì sao nghệ sĩ đến","Rừng thông, biển, nơi lánh sau động đất","Thuê rẻ, không khí làng trên đồi","Thông, sương, lịch sử; cần thêm chỗ ở giá chịu được"],["Chỗ gặp nhau","Hội mỹ thuật, nhà hát trong rừng","Xưởng chung, quán, cabaret","Sân khấu ngoài trời, xưởng chung, quán trong công viên"],["Sức ép","Thương mại hóa, du lịch","Du lịch đại trà, giá thuê","Đúng vấn đề chị nêu: du lịch giá rẻ"],["Bài học","Giữ bằng quy hoạch","Mất nghệ sĩ khi hết chỗ rẻ","Công trình nên có thiết chế giữ studio cho nghệ sĩ, không thành điểm check-in"]])}</section>'''
dl=f'''<section id="dalat"><h2>Đối chứng ngay tại Đà Lạt (chị có nhắc trong bản ghi)</h2>{tb(["Nơi","Có gì","Ghi chú"],[["Phố Bên Đồi","Hơn 600 m²: studio, gallery, nhạc sống, xưởng gốm, thư viện, cà phê; dự án nghệ thuật từ 2016","Chị nhận xét còn hơi nhỏ, người ta còn ngại tới"],["Cù Rú (nhóm Sao La)","Quán trên đất nông nghiệp cũ, một phần trong nhà kính cũ; 3 studio riêng, xưởng sơn mài, gốm, gỗ – kim loại; nghệ sĩ thường ở 1–2 tháng","Chị nhận xét mang tính cá nhân, nhỏ"]])}<p class="src">Nguồn: {A([("Saigoneer","https://www.saigoneer.com/saigon-music-art/28880-exploring-vietnam%E2%80%99s-dynamic,-diverse-artist-residencies-part-one-southern-region"),("Doanh Nhân Plus","https://doanhnhanplus.vn/pho-ben-doi-gioi-thieu-khong-gian-creative-studio-581899.html")])} · Bản ghi còn nhắc “Nhà Sàn” và “VAC” ở Hà Nội, mình chưa tra.</p></section>'''
cnt={x:[name(k) for k in order if S[k][1]==x] for x in KC}
q=f'''<section id="quyet"><h2>Giữ, cân nhắc hay bỏ: đề xuất và câu hỏi cho bạn</h2>{tb(["Đề xuất","Công trình"],[[f"{x} ({len(v)})",", ".join(v)] for x,v in cnt.items()])}<h3>Trả lời giúp để chốt</h3><ol><li>Chị nói đề tài thiên về “trung tâm” hơn bảo tàng. Có giữ SESC và Arquipélago dù lưu trú yếu hoặc không có?</li><li>Thư viện chính gửi chị nên có bao nhiêu công trình: khoảng 6, 9 hay tất cả?</li><li>Casa Wabi, Fogo, Djerassi ở nơi xa đô thị: có giữ để học riêng không gian lưu trú không?</li><li>Chị đang đọc Design with Nature và lo đất trũng, ngập. Có nên tăng trọng số cho địa hình, nước?</li><li>Phương án quy hoạch đang nghiên cứu có tầng ngầm và bãi xe. Bạn hoặc chị có hồ sơ khu đất, hay muốn đề tài đi theo hướng đối thoại với phương án đó?</li></ol></section>'''
nav='<a href="#khudat">Khu đất</a><a href="#thangdiem">Thang điểm</a><a href="#xephang">Xếp hạng</a><a href="#matran">Ma trận</a><a href="#dexuat">Đề xuất cho Đà Lạt</a>'+''.join(f'<a href="#{k}">{i}. {E(name(k).split(" – ")[0])}</a>' for i,k in enumerate(order[:10],1))+'<a href="#langnghesi">Carmel, Montmartre</a><a href="#dalat">Đà Lạt</a><a href="#quyet">Giữ hay bỏ</a><a href="#thuvien">Thư viện công năng</a>'
css2='.rub td,.rub th{min-width:120px;vertical-align:top}.sct{margin:10px 0}.dg{margin:14px 0}.dg svg text{font-family:inherit}.art{margin:12px 0}.art li{margin:4px 0}.wait{color:var(--mu);font-size:13px}.tierh{border-top:6px solid var(--fg);padding-top:10px;margin:64px 0 0;font-size:24px}.tierh+section{border-top:0;margin-top:8px}.rank{display:flex;gap:10px;align-items:center;margin-bottom:4px}.rank b{background:var(--fg);color:var(--bg);padding:2px 10px;font-size:13px}.kp{font-style:normal;font-size:11px;border:1px solid var(--fg);padding:0 6px;margin-left:4px;white-space:nowrap}.k2{border-style:dashed}.k3{border-color:var(--ln);color:var(--mu)}summary{cursor:pointer;margin:12px 0}ul,ol{padding-left:18px;margin:4px 0}'
pre=src[src.index("page=f'''"):]
style=pre[pre.index('<link href'):pre.index('</style><style>')]
style=style.replace('{{','{').replace('}}','}')
css1=css.replace('{{','{').replace('}}','}')
page=f'''<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Thư viện case study lưu trú nghệ sĩ</title>{style}</style><style>{css1}{css2}</style></head><body><main>
<div class="num">Đề tài chị Hương Phan · Phần của Nhó · 03.12.2026</div><h1>Case study lưu trú nghệ sĩ và trung tâm sáng tác, xếp theo khu đất công viên Ánh Sáng</h1>
<p><small>Đọc từ trên xuống: khu đất và tiêu chí, bảng xếp hạng, rồi từng công trình theo đúng thứ hạng. Phần mô tả lấy từ nguồn ghi cuối mỗi mục; điểm, nhãn Giữ/Bỏ và khung suy luận là của Claude.</small></p><nav>{nav}</nav>
{site}{rankh}{matrix}{cards}{dexuat}{lang}{dl}{q}
<section id="thuvien"><h2>Thư viện công năng đề xuất</h2><p><small>Claude tự tổng hợp, chưa có diện tích.</small></p><div class="scroll"><table><tr><th>Cụm</th><th>Không gian</th><th>Tham khảo từ</th></tr>{librows}</table></div></section>
</main></body></html>'''
open('/home/claude/art/index.html','w',encoding='utf-8').write(page)
print([(i,name(k),round(sc(k),2),S[k][1]) for i,k in enumerate(order,1)])
