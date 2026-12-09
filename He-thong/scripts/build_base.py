import json,os,html
E=html.escape
# tag: S = từ nguồn, C = Claude nhận xét
P=[
dict(id="acac",ten="Aomori Contemporary Art Centre (ACAC)",nuoc="Nhật Bản",loai="Lưu trú + sáng tác + trưng bày",
 info=[("Địa điểm","Chân núi Hakkoda, Aomori"),("KTS","Tadao Ando (cộng tác: Hironobu Wakayama)"),("Năm","2001"),("Diện tích","4.015 m²"),("Vận hành","Đại học Công lập Aomori")],
 hay="“Kiến trúc vô hình”: giấu công trình trong rừng, không phá địa hình đồi. Ba chức năng tách thành ba nhà nên ở, làm và trưng bày có nhịp riêng.",
 site="Đặt trong rừng trên đồi, ba khối chính bố trí theo địa hình để giữ cảnh quan.",
 khoi="Nhà triển lãm có gallery hình móng ngựa và sân khấu ngoài trời, bên cạnh mặt nước; bê tông trần tương phản với rừng.",
 bandia="Lấy rừng và thiên nhiên làm chủ đề; trung tâm đặt trọng tâm vào giao lưu giữa vùng đất với nghệ sĩ, thiên nhiên với nghệ thuật.",
 o="Có một Residential Hall riêng cho nghệ sĩ lưu trú. Xưởng dùng chung trong Creative Hall.",
 cn=[("Exhibition Hall","2 gallery (lớn, nhỏ), sân khấu ngoài trời"),("Creative Hall","Xưởng mộc, in ấn, xưởng chung"),("Residential Hall","Chỗ ở nghệ sĩ")],
 gl="Ba trụ cột: lưu trú nghệ sĩ, triển lãm, giáo dục.",
 dl="Gần Đà Lạt nhất về cảm giác rừng thông trên đồi. Tách 3 khối theo cao độ, nối bằng đường đi trong rừng để sương và cảnh quan chen vào giữa.",
 han="Nằm trong khuôn viên đại học, xa trung tâm. Khu đất công viên Ánh Sáng nằm giữa đô thị nên không bê nguyên sự tách biệt này được.",
 src=[("ACAC – About","https://acac-aomori.jp/?p=7"),("Tohoku Kanko","https://tohokukanko.jp/en/attractions/print_1002441.html"),("AIR_J","https://air-j.info/en/article/reports-interviews/now08/"),("Archiweb","https://archiweb.cz/en/b/centrum-soucasneho-umeni-aomori-acac")]),
dict(id="treasure",ten="Treasure Hill Artist Village (寶藏巖)",nuoc="Đài Loan",loai="Làng nghệ sĩ, cải tạo khu dân cư tự phát",
 info=[("Địa điểm","Sườn núi cạnh sông Tân Điếm, Đài Bắc"),("Tác giả","Chính quyền Đài Bắc cùng giới hoạt động xã hội (không phải một KTS)"),("Năm","Mở lại 10/2010 sau hơn 4 năm cải tạo"),("Quy mô","17 studio, 2 phòng tập, 3 không gian triển lãm (số liệu 2015)")],
 hay="Khu định cư từng bị đưa vào diện giải tỏa được giữ lại theo hướng “bảo tồn sống”: cư dân cũ và nghệ sĩ cùng ở.",
 site="Cụm nhà nhỏ chồng lớp trên sườn đồi, hẻm và bậc thang len giữa các nhà.",
 khoi="Không xây khối lớn. Sửa từng nhà có sẵn thành studio, nhà trọ, tiệm sách; không gian công cộng là hẻm, sân, bậc thềm.",
 bandia="Chất liệu bản địa chính là lịch sử khu ở: kho đạn thời Nhật, khu cư trú của lính và người di cư sau nội chiến.",
 o="Nghệ sĩ ở xen trong làng, hàng xóm là cư dân gốc. Đơn xin lưu trú đề xuất dự án gắn bảo tồn khu định cư với nghệ thuật và đời sống cộng đồng.",
 cn=[("Sáng tác","Studio, phòng tập"),("Trưng bày","Không gian triển lãm, tác phẩm trên tường và ngõ"),("Cộng đồng","Nhà ở cư dân, tiệm tạp hóa, tiệm sách"),("Lưu trú","Studio nghệ sĩ, nhà trọ")],
 gl="Cư dân dẫn tour cuối tuần, kể lịch sử khu làng.",
 dl="Rất sát chuyện ấp Ánh Sáng và khu đất quy hoạch treo bên cạnh: người dân gốc có thể là chủ thể của công trình, không chỉ là khán giả.",
 han="Chỉ 22 hộ gốc quay lại được; có nghiên cứu phê bình là “bảo tàng hóa”, làm tan cộng đồng. Đây là rủi ro đề tài nên trả lời trước.",
 src=[("World Cities Culture Forum","https://worldcitiescultureforum.com/city-project/taipei-co-habitation-between-artists-and-residents/"),("Bộ Văn hóa Đài Loan","https://www.moc.gov.tw/en/information_246_77369.html"),("Wikipedia","https://en.wikipedia.org/wiki/Treasure_Hill"),("Rogelja, UCL","https://discovery.ucl.ac.uk/id/eprint/10092594/")]),
dict(id="thread",ten="Thread – Artist Residency & Cultural Centre",nuoc="Senegal",loai="Lưu trú + trung tâm cộng đồng",
 info=[("Địa điểm","Làng Sinthian, đông nam Senegal"),("KTS","Toshiko Mori Architect"),("Năm","Hoàn thành 2015"),("Chủ đầu tư","Josef and Anni Albers Foundation"),("Ghi nhận","Vào shortlist Aga Khan 2014–2016; giải AIA 2017")],
 hay="Một mái nhà làm hai việc: che không gian sinh hoạt và hứng nước mưa cho làng dùng mùa khô.",
 site="Làng xa xôi, thiếu tài nguyên, khí hậu có mùa mưa và mùa khô rõ.",
 khoi="Mái dốc lớn bằng tre và rạ, uốn quanh các sân trong; tường gạch địa phương đục lỗ cho thông gió.",
 bandia="Vật liệu và thợ địa phương, kỹ thuật truyền thống kết hợp cải tiến kết cấu; dân làng lát sàn và cùng bảo trì.",
 o="Hai chỗ ở cho nghệ sĩ nằm sát bên trung tâm, đồ đạc và hoa văn làm từ vật liệu tại chỗ.",
 cn=[("Lưu trú","2 chỗ ở nghệ sĩ"),("Sáng tác","Không gian studio"),("Cộng đồng","Nơi tụ họp, biểu diễn, triển lãm, thư viện"),("Hạ tầng","Bể chứa nước, nông nghiệp, trạm sạc điện thoại")],
 gl="Nghệ sĩ quốc tế và nghệ sĩ địa phương dùng chung không gian với dân làng hằng ngày.",
 dl="Mẫu tốt cho cách “nối thêm một vấn đề tự nhiên” như trong cuộc nói chuyện: mái giải quyết nước mưa, ngập ở vùng trũng công viên.",
 han="Quy mô làng, rất nhỏ so với một đồ án tốt nghiệp; học nguyên lý, không học quy mô.",
 src=[("Aga Khan","https://the.akdn/en/architecture/project/thread-artist-residency-and-cultural-centre"),("Architectural Record","https://www.architecturalrecord.com/articles/7998-thread-artists-residence-amp-cultural-center"),("Domus","https://domusweb.it/en/architecture/2015/03/20/toshiko_mori_thread.html"),("Archnet","https://archnet.org/sites/15152")]),
dict(id="wabi",ten="Casa Wabi",nuoc="Mexico",loai="Lưu trú + trung tâm nghệ thuật",
 info=[("Địa điểm","Gần Puerto Escondido, Oaxaca, giữa Thái Bình Dương và dãy Sierra Madre del Sur"),("KTS","Tadao Ando"),("Năm","2014"),("Người sáng lập","Nghệ sĩ Bosco Sodi")],
 hay="Một bức tường bê tông dài 312 m, cao 3,6 m tổ chức toàn bộ công trình và chia công cộng với riêng tư.",
 site="Dải đất ven biển; tường chạy đông – tây song song bờ.",
 khoi="Bố cục như la bàn: tường làm trục, các khối nhỏ tỏa ra. Bê tông của Ando đi cùng mái lá palapa truyền thống.",
 bandia="Mái palapa và cấu trúc mở hông lấy từ kiến trúc dân gian địa phương.",
 o="6 phòng ở riêng; nghệ sĩ ở từ vài tuần đến ba tháng. Phần riêng tư nằm phía nam tường, công cộng phía bắc.",
 cn=[("Lưu trú","6 phòng ngủ riêng"),("Sáng tác","2 studio kín, 6 studio mở"),("Trưng bày","Gallery 450 m²"),("Chung","Palapa đa năng, phòng chiếu / khán phòng"),("Ngoài trời","Vườn thực vật")],
 gl="Mỗi nghệ sĩ gắn với chương trình cộng đồng; dự án từng thuê hai nhà nhân học địa phương làm cầu nối.",
 dl="Học cách dùng một “đường xương sống” để phân lớp công cộng – bán công cộng – riêng, có thể chạy theo đường đồng mức.",
 han="Vị trí biệt lập, chi phí cao; tường dài dễ thành rào chắn nếu đặt giữa công viên đô thị.",
 src=[("casawabi.org","https://casawabi.org/en/"),("Dezeen","https://www.dezeen.com/?p=832906"),("RIBAJ","https://ribaj.com/buildings/casa-wabi-mexico-architect-tadao-ando"),("Monocle","https://monocle.com/magazine/issues/87/shore-start")]),
dict(id="fogo",ten="Fogo Island Arts Studios",nuoc="Canada",loai="Studio phân tán + nhà ở trong làng",
 info=[("Địa điểm","Đảo Fogo, Newfoundland"),("KTS","Todd Saunders / Saunders Architecture"),("Năm","2010–2011"),("Đơn vị","Shorefast Foundation / Fogo Island Arts"),("Quy mô","Kế hoạch 6 studio; 4 cái đầu: Long, Tower, Bridge, Squish")],
 hay="Không gom thành một tòa nhà: mỗi studio là một khối nhỏ đặt ở một cảnh đặc biệt, tạo thành hành trình khắp đảo.",
 site="Ghềnh đá ven Đại Tây Dương, sườn dốc bên hồ nước; mỗi studio gắn với một cộng đồng gần đó.",
 khoi="Khối gỗ góc cạnh, đứng trên cọc (Long, Bridge) để chạm đất ít nhất; mỗi hình khối đóng khung một hướng nhìn.",
 bandia="Dùng nghệ thuật và văn hóa để hồi sinh một hòn đảo xa xôi; khôi phục nhà truyền thống làm chỗ ở.",
 o="Chỗ ở là nhà truyền thống được phục hồi trong làng; studio nằm ngoài thiên nhiên, không nối lưới (pin mặt trời, bếp củi, toilet ủ phân).",
 cn=[("Studio","Không gian làm việc trống, tối đa tường và sàn"),("Phụ trợ","Bếp nhỏ, toilet ủ phân"),("Lưu trú","Nhà truyền thống trong làng")],
 gl="Nghệ sĩ ở trong cộng đồng, đi bộ ra studio.",
 dl="Gợi ý mạng lưới “trạm sáng tác” dọc tuyến công viên Ánh Sáng – hồ Xuân Hương – đồi Cù, với một trung tâm chính.",
 han="Phụ thuộc quỹ từ thiện mạnh; studio phân tán khó quản lý và khó làm biểu diễn lớn.",
 src=[("Fogo Island Arts","https://fogoislandarts.ca/?p=165"),("Dezeen – Long Studio","https://www.dezeen.com/2011/05/09/long-studio-by-saunders-architecture/"),("MCHAP","https://www.mchap.co/mchap-emerge-2014-projects/fogo-island-studios-(long%2C-squish%2C-bridge%2C-tower)")]),
dict(id="arq",ten="Arquipélago – Contemporary Arts Centre",nuoc="Bồ Đào Nha (quần đảo Azores)",loai="Trung tâm sáng tác đa chức năng, có chỗ ở",
 info=[("Địa điểm","Ribeira Grande, đảo São Miguel"),("KTS","Menos é Mais + João Mendes Ribeiro"),("Năm","2014"),("Diện tích","12.914 m²"),("Ghi nhận","Shortlist giải Mies van der Rohe 2015")],
 hay="Cải tạo nhà máy rượu – thuốc lá bỏ hoang thành trung tâm nghệ thuật; khối mới “biến tấu lặng lẽ” bên cạnh khối cũ.",
 site="Thị trấn trên đảo núi lửa giữa Đại Tây Dương.",
 khoi="Giữ nhà đá cũ, thêm hai khối bê tông mới (một sáng, một tối); sân trong xen giữa tạo một “quần đảo” khối.",
 bandia="Giữ tính công nghiệp và ký ức hai nghề làm giàu của đảo; đá núi lửa đối thoại với bê tông.",
 o="Có chỗ ở cho nghệ sĩ lưu trú trong cùng tổ hợp.",
 cn=[("Trưng bày","Các phòng triển lãm"),("Biểu diễn","Hội trường đa năng"),("Nghiên cứu","Phòng lab, kho lưu trữ"),("Sáng tác","Studio nghệ sĩ"),("Lưu trú","Chỗ ở nghệ sĩ")],
 gl="Định vị là không gian trao đổi giữa con người, tri thức và sự kiện.",
 dl="Bộ công năng gần nhất với hướng “trung tâm”: lưu trữ + nghiên cứu + sáng tác + biểu diễn + ở. Nên dùng làm khung cho nhiệm vụ thiết kế.",
 han="Quy mô lớn, vốn nhà nước; cần có công trình cũ đáng giữ.",
 src=[("Trang chính thức","https://arquipelagocentrodeartes.azores.gov.pt/en/?p=1817"),("Dezeen","https://www.dezeen.com/?p=644918"),("Domus","https://domusweb.it/en/architecture/2015/03/24/arquipelago_contemporary_arts_centre.html")]),
dict(id="sesc",ten="SESC Pompéia",nuoc="Brazil",loai="Trung tâm văn hóa – xưởng sáng tác, không lưu trú",
 info=[("Địa điểm","São Paulo"),("KTS","Lina Bo Bardi"),("Năm","1977–1986"),("Vận hành","SESC (tổ chức phi lợi nhuận)")],
 hay="Không phá nhà máy thùng thép cũ mà giữ tinh thần tụ họp đã có, biến thành nơi ai cũng vào được.",
 site="Khu công nhân trong đô thị; dải không được xây tách hai tháp mới.",
 khoi="Nhà xưởng gạch giữ lại; thêm tháp bê tông thô cho thể thao, tháp nước và 8 cầu nối trên cao.",
 bandia="Đưa đời sống bình dân và thủ công vào kiến trúc; không gian kiểu “đường phố trong nhà”.",
 o="Không có lưu trú.",
 cn=[("Sáng tạo","Xưởng thủ công"),("Biểu diễn","Nhà hát"),("Trưng bày","Không gian mở lớn"),("Đời sống","Quán ăn uống chung"),("Thể thao","Hai tháp: sân thể thao, hồ bơi, thay đồ")],
 gl="Người dân dùng hằng ngày, nghệ thuật trộn với nghỉ ngơi.",
 dl="Bài học để dân Đà Lạt có lý do đến mỗi ngày: thêm chức năng đời thường, không chỉ trưng bày.",
 han="Không giải bài toán nghệ sĩ lưu trú; phải ghép với một mẫu residency.",
 src=[("Wikipedia","https://en.wikipedia.org/wiki/SESC_Pompeia"),("C20 Society","https://c20society.org.uk/building-of-the-month/sesc-pompeia-sao-paulo-brazil"),("EPFL Living Archives","https://livingarchives.epfl.ch/projects/7261/sesc-pompeia-sao-paulo-1977-1982-lina-bo-bardi/")]),
dict(id="muong",ten="Không gian Văn hóa Mường (Muong Studio)",nuoc="Việt Nam",loai="Bảo tàng tư nhân + xưởng + nghệ sĩ lưu trú",
 info=[("Địa điểm","Ngoại vi TP Hòa Bình cũ"),("Người sáng lập","Họa sĩ Vũ Đức Hiếu"),("Năm","Từ 2007"),("Quy mô","Khoảng 5 ha đồi; hơn 3.000 hiện vật")],
 hay="Một nghệ sĩ tự dựng nơi vừa giữ văn hóa Mường vừa cho nghệ thuật đương đại đối thoại với nó.",
 site="Sườn đồi nhấp nhô, rừng cây.",
 khoi="Quần thể nhà sàn và nhà bằng vật liệu tự nhiên rải trên đồi; không phải một tòa nhà thiết kế thống nhất.",
 bandia="Hiện vật đặt trong không gian sống nguyên mẫu; nghệ sĩ làm tác phẩm từ đất, đá, cây, lá tại chỗ; có lò gốm.",
 o="Nghệ sĩ ở và làm việc tại studio trong khuôn viên theo từng đợt workshop, sự kiện.",
 cn=[("Lưu giữ","Nhà sàn, không gian trưng bày hiện vật"),("Sáng tác","Studio, xưởng gốm"),("Ngoài trời","Điêu khắc, sắp đặt trên đồi"),("Giao lưu","Workshop, sự kiện, thăm bản")],
 gl="Đợt “Nghệ thuật dưới mái nhà sàn” quy tụ gần 70 nghệ sĩ trong nước và 15 quốc gia.",
 dl="Dẫn chứng trong nước cho câu hỏi “mô hình này ở Việt Nam có chạy được không”.",
 han="Dựa nhiều vào một cá nhân; tư liệu bản vẽ kiến trúc ít.",
 src=[("Tiền Phong","https://tienphong.vn/van-nghe/553329/Nghe-thuat-duong-dai-doi-thoai-van-hoa-Muong-tpp.html"),("VietnamPlus","https://www.vietnamplus.vn/nghe-thuat-duoi-mai-nha-san-ngay-hoi-cua-nghe-sy-post167327.vnp"),("Đại biểu Nhân dân","https://daibieunhandan.vn/mo-xuong-ke-chuyen-gom-muong-10344039.html"),("Mia.vn","https://mia.vn/cam-nang-du-lich/bao-tang-khong-gian-van-hoa-muong-18233")]),
]
lib=[("Lưu giữ – diễn giải","Kho tư liệu, phòng trưng bày cố định, phòng trưng bày thay đổi","Arquipélago, Mường, ACAC"),
("Nghiên cứu","Thư viện, lab, phòng tư liệu âm thanh – hình ảnh","Arquipélago, Thread"),
("Sáng tác","Studio kín, studio mở, xưởng mộc, in, gốm, phòng tập","ACAC, Casa Wabi, Treasure Hill, Mường"),
("Biểu diễn","Hội trường đa năng, sân khấu ngoài trời, phòng chiếu","ACAC, SESC, Casa Wabi, Arquipélago"),
("Lưu trú nghệ sĩ","Phòng riêng, bếp và phòng khách chung, hiên làm việc","Casa Wabi, ACAC, Thread, Fogo"),
("Giao lưu cộng đồng","Sân chung, quán ăn, tiệm sách, lớp workshop","SESC, Thread, Treasure Hill"),
("Cảnh quan – hạ tầng","Vườn, đường dạo tác phẩm, hứng và trữ nước mưa","Casa Wabi, Thread, Fogo")]
imgs=json.load(open('/tmp/s/imgs.json')) if os.path.exists('/tmp/s/imgs.json') else {}
def fig(k):
    l=imgs.get(k,[])
    if not l: return '<p class="wait">Chưa có hình cho công trình này (đang tìm). Xem ảnh ở các link nguồn bên dưới.</p>'
    return '<div class="gal">'+''.join(f'<figure><img src="img/{E(f["file"])}" alt="{E(f["cap"])}" loading="lazy"><figcaption>{E(f["cap"])}<br><small>{E(f["credit"])} · <a href="{E(f["url"])}">nguồn ảnh</a></small></figcaption></figure>' for f in l)+'</div>'
def sec(i,p):
    rows=''.join(f'<tr><th>{E(a)}</th><td>{E(b)}</td></tr>' for a,b in p["info"])
    cn=''.join(f'<div class="blk"><b>{E(a)}</b><span>{E(b)}</span></div>' for a,b in p["cn"])
    def it(t,v): return f'<h3>{t}</h3><p>{E(v)}</p>'
    return f'''<section id="{p["id"]}"><div class="num">{i:02d} · {E(p["nuoc"])}</div><h2>{E(p["ten"])}</h2><div class="tag">{E(p["loai"])}</div>
{fig(p["id"])}<table class="info">{rows}</table>
<div class="hay"><b>Hay ở chỗ nào</b><p>{E(p["hay"])}</p></div>
<div class="two"><div>{it("Site",p["site"])}{it("Hình khối",p["khoi"])}{it("Chuyển hóa bản địa",p["bandia"])}</div><div>{it("Không gian lưu trú",p["o"])}{it("Giao lưu, loại hình sáng tác",p["gl"])}</div></div>
<h3>Khối công năng</h3><div class="blocks">{cn}</div>
<div class="cl"><em>Nhận xét của Claude (tự suy luận)</em><p><b>Học được cho Đà Lạt:</b> {E(p["dl"])}</p><p><b>Cần cẩn thận:</b> {E(p["han"])}</p></div>
<p class="src">Nguồn: {" · ".join(f'<a href="{E(u)}">{E(n)}</a>' for n,u in p["src"])}</p></section>'''
nav=''.join(f'<a href="#{p["id"]}">{i:02d} {E(p["ten"].split(" – ")[0].split(" (")[0])}</a>' for i,p in enumerate(P,1))
cmp=''.join(f'<tr><td><a href="#{p["id"]}">{E(p["ten"].split(" (")[0])}</a></td><td>{E(p["nuoc"])}</td><td>{E(p["loai"])}</td><td>{E(p["hay"].split(":")[0].split(";")[0])}</td></tr>' for p in P)
librows=''.join(f'<tr><th>{E(a)}</th><td>{E(b)}</td><td>{E(c)}</td></tr>' for a,b,c in lib)

G=[("Villa Kujoyama","Nhật Bản · 1992","Khu lưu trú Pháp – Nhật trên núi Higashiyama, Kyoto; 6 xưởng kiêm chỗ ở, khoảng 15 nghệ sĩ mỗi năm. KTS Kato Kunio (một nguồn ghi thêm Uzushi Nakamura).","Khớp",[("Wikipedia (bản sao)","https://wiki.riteme.site/wiki/Villa_Kujoyama"),("ICA Kyoto","https://icakyoto.art/en/journal/articles/85784/"),("Pen","https://pen-online.com/design/the-architectural-project-behind-villa-kujoyama/")]),
("Fordypningsrommet Fleinvær","Na Uy · 2017","TYIN Tegnestue + Rintala Eggertsson, 123 m². 9 khối nhỏ mỗi khối một chức năng: 4 cabin ngủ, bếp, nhà tắm, studio, sauna, tháp suy tưởng; nâng khỏi mặt đá.","Khớp phần lớn. Chưa thấy nguồn cho “phòng hòa nhạc”.",[("ArchDaily","https://www.archdaily.com/873778/fleinvaer-refugium-tyin-tegnestue-plus-rintala-eggertsson-architects"),("Dwell","https://www.dwell.com/article/grab-your-friends-and-escape-to-a-remote-cabin-cluster-on-a-norwegian-island-979ac697"),("Designboom","https://designboom.com/?p=477572")]),
("Fabrica Benetton","Ý · 1994–2000","Tadao Ando phục chế và mở rộng biệt thự Veneto thế kỷ 17; điểm hay nhất là quảng trường elip đào chìm, quanh đó là lab, văn phòng, thư viện xoắn.","Khớp. ChatGPT bỏ sót quảng trường chìm; cách bố trí phòng ở vẫn chưa rõ.",[("Atlante","https://atlantearchitetturacontemporanea.cultura.gov.it/en/fabrica-benetton-villorba-tv/"),("Archilovers","https://archilovers.com/projects/239056/fabrica-research-centre.html"),("Divisare","https://produzione.divisare.com/projects/331126-tadao-ando-francesco-radino-fabrica")]),
("Sanskriti Kendra","Ấn Độ · khai trương 1993","Làng sáng tạo ở chân dãy Aravalli: 8 căn studio hai tầng và 4 dormitory; KTS Upal Ghosh, cảnh quan Mohammad Shaheer.","Sửa năm: 1993 (ChatGPT ghi khoảng 1990). Diện tích nguồn lệch nhau: 7 hoặc 8,7 acres.",[("TransArtists","https://transartists.org/air/sanskriti-foundation"),("Scribd – case study","https://www.scribd.com/document/376910439/Case-Study")]),
("A. Farm","Việt Nam · 2018","Giai đoạn 1 ở Quận 12 (nhà xưởng cải tạo, 6 studio lớn, gallery, sân). Mở lại 12/2023 ở Thảo Điền: Tree House 500 m² studio chung và tầng 6 khách sạn Amanaki 200 m².","Sửa: nguồn ghi 6 studio, không phải 5. Chưa thấy nguồn cho “nhà máy hương liệu”.",[("Goethe-Institut","https://goethe.de/ins/vn/en/kul/rep/far.html"),("Open call","https://www.goethe.de/resources/files/pdf319/en_open-call---vietnamese-artist-season-5-2.pdf"),("Culture360","https://culture360.asef.org/opportunities/viet-nam-farm-artist-residencies-san-art/")]),
("Bảo tàng Vũ Dân Tân","Việt Nam · mở cửa 12/2025","KTS Hoàng Lê, 443 Ngọc Thụy, Long Biên, dựng trên chỗ xưởng làm việc của nghệ sĩ; bảo tồn, nghiên cứu, trưng bày.","Chưa xác nhận được phần residency, 3 tầng, vườn Nhật. Đừng đưa vào nhóm lưu trú khi chưa kiểm tra.",[("Việt Nam News","https://vietnamnews.vn/life-style/1731325/vu-dan-tan-citizen-of-the-world-to-tell-story-about-viet-nam-s-pioneering-artist.html"),("Hanoi Grapevine","https://hanoigrapevine.com/?p=201539")])]
gpt=''.join(f'<div class="blk" style="margin:10px 0;font-size:14px"><b>{E(n)}</b><span class="src">{E(c)}</span><p>{E(d)}</p><p><b>Đối chiếu:</b> {E(v)}</p><p class="src">Nguồn: {" · ".join(f"<a href=\"{E(u)}\">{E(t)}</a>" for t,u in l)}</p></div>' for n,c,d,v,l in G)

W=[("Site, hình khối",25),("Chuyển hóa bản địa",20),("Lưu trú nghệ sĩ",20),("Công năng, giao lưu",20),("Hợp với Đà Lạt",15)]
R=[("Treasure Hill","treasure",[4,5,4,5,5],"Nghệ sĩ và cư dân gốc cùng ở; sát chuyện ấp Ánh Sáng nhất"),
("Casa Wabi","wabi",[5,4,5,4,3],"Bố cục một trục rất rõ, chỗ ở và cộng đồng đều mạnh"),
("Fogo Island Studios","fogo",[5,5,4,3,4],"Studio phân tán gắn cảnh quan, bản địa rất rõ"),
("ACAC Aomori","acac",[5,3,4,4,5],"Cách giấu công trình trong rừng đồi"),
("Thread","thread",[4,5,3,5,3],"Một mái nhà giải quyết cả nước và cộng đồng"),
("Arquipélago","arq",[4,4,3,5,4],"Bộ công năng gần hướng “trung tâm” nhất"),
("Sanskriti Kendra","chatgpt",[4,4,4,4,3],"Mô hình làng sáng tạo quanh sân vườn"),
("Không gian Văn hóa Mường","muong",[3,5,3,4,4],"Dẫn chứng mạnh trong nước"),
("Villa Kujoyama","chatgpt",[4,3,5,2,4],"Chỗ ở kiêm xưởng trên núi"),
("Fordypningsrommet Fleinvær","chatgpt",[5,3,4,2,3],"Mỗi cabin một chức năng"),
("SESC Pompéia","sesc",[4,4,1,5,3],"Công cộng rất mạnh nhưng không có lưu trú"),
("Fabrica Benetton","chatgpt",[4,3,1,3,2],"Quảng trường chìm hay, thông tin lưu trú chưa rõ"),
("A. Farm","chatgpt",[2,3,3,3,2],"Chương trình tốt, kiến trúc ít để học"),
("Bảo tàng Vũ Dân Tân","chatgpt",[2,3,1,2,2],"Chưa xác nhận được phần lưu trú")]
R=sorted(R,key=lambda r:-sum(a*b for a,(_,b) in zip(r[2],W)))
def sc(r): return sum(a*b for a,(_,b) in zip(r[2],W))/100
bars=''
for i,r in enumerate(R,1):
    v=sc(r); cls="t1" if i==1 else "t5" if i<=5 else "t10" if i<=10 else "tx"
    bars+=f'<a class="bar {cls}" href="#{r[1]}" title="{E(r[0])}: {v:.2f}/5"><span class="rk">{i}</span><span class="nm">{E(r[0])}<small>{E(r[3])}</small></span><span class="tr"><i style="width:{v/5*100:.0f}%"></i></span><span class="vl">{v:.2f}</span></a>'
    if i in (1,5,10): bars+=f'<div class="cut">hết Top {i}</div>'
head=''.join(f'<th>{E(n)}<br><small>{w}%</small></th>' for n,w in W)
body=''.join(f'<tr><td>{i}</td><th>{E(r[0])}</th>'+''.join(f'<td class="c s{x}">{x}</td>' for x in r[2])+f'<td><b>{sc(r):.2f}</b></td></tr>' for i,r in enumerate(R,1))
rank=f'<section id="xephang"><h2>Xếp hạng ưu tiên</h2><p><small>Đây là chấm điểm chủ quan của Claude (thang 1–5, có trọng số), không phải xếp hạng từ nguồn nào. 6 công trình từ gợi ý ChatGPT có ít tư liệu hơn nên điểm kém chắc hơn.</small></p><div class="hay"><b>Top 1: {E(R[0][0])}</b><p>{E(R[0][3])}. Hạng 2–6 sát điểm nhau, đổi trọng số có thể đổi thứ tự.</p></div><div class="bars">{bars}</div><h3>Bảng điểm chi tiết</h3><div class="scroll"><table><tr><th>Hạng</th><th>Công trình</th>{head}<th>Tổng</th></tr>{body}</table></div></section>'
css='.bars{{margin:14px 0}}.bar{{display:grid;grid-template-columns:28px minmax(0,1.3fr) minmax(0,1fr) 40px;gap:10px;align-items:center;text-decoration:none;padding:6px 0}}.bar:hover{{background:var(--soft)}}.rk,.vl{{font-weight:600;font-size:13px}}.nm{{font-size:13.5px}}.nm small{{display:block}}.tr{{height:12px}}.tr i{{display:block;height:100%;background:var(--ln);border-radius:0 4px 4px 0}}.t10 i{{background:var(--mu);opacity:.55}}.t5 i{{background:var(--mu)}}.t1 i{{background:var(--fg)}}.cut{{border-top:1px dashed var(--mu);font-size:11px;color:var(--mu);text-align:right;margin:2px 0}}.c{{text-align:center}}.s4{{background:var(--soft)}}.s5{{background:var(--ln)}}'
page=f'''<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Thư viện case study lưu trú nghệ sĩ</title>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;600&display=swap" rel="stylesheet">
<style>:root{{--bg:#fbfbf9;--fg:#161616;--mu:#6b6b6b;--ln:#d9d9d4;--soft:#f0f0ec}}@media(prefers-color-scheme:dark){{:root{{--bg:#131313;--fg:#ececea;--mu:#9c9c98;--ln:#333;--soft:#1d1d1d}}}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--fg);font:300 15px/1.65 'Be Vietnam Pro',system-ui,sans-serif}}main{{max-width:960px;margin:auto;padding:32px 20px 80px}}
h1{{font-weight:600;font-size:30px;line-height:1.25;margin:0 0 8px}}h2{{font-weight:600;font-size:22px;margin:4px 0}}h3{{font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;margin:18px 0 4px}}p{{margin:4px 0}}a{{color:inherit}}b{{font-weight:600}}
nav{{display:flex;flex-wrap:wrap;gap:6px;margin:20px 0}}nav a{{border:1px solid var(--ln);padding:4px 10px;text-decoration:none;font-size:13px}}
section{{border-top:1px solid var(--fg);padding-top:16px;margin-top:48px}}.num,.tag,.src,figcaption,small{{color:var(--mu);font-size:12.5px}}
table{{width:100%;border-collapse:collapse;margin:14px 0;font-size:13.5px}}th,td{{border-bottom:1px solid var(--ln);padding:7px 8px;text-align:left;vertical-align:top}}th{{font-weight:600}}.info th{{width:150px}}.scroll{{overflow-x:auto}}
.hay{{background:var(--soft);padding:12px 16px}}.two{{display:grid;grid-template-columns:1fr 1fr;gap:0 28px}}@media(max-width:640px){{.two{{grid-template-columns:1fr}}}}
.blocks{{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}}.blk{{border:1px solid var(--ln);padding:10px;font-size:13px}}.blk b{{display:block}}
.cl{{border-left:2px solid var(--fg);padding:4px 0 4px 14px;margin-top:18px}}.cl em{{font-size:12px;color:var(--mu)}}
.gal{{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin:14px 0}}figure{{margin:0}}img{{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:var(--soft)}}.wait{{border:1px dashed var(--ln);padding:20px;text-align:center;color:var(--mu);margin:14px 0}}</style><style>{css.replace("{{","{").replace("}}","}")}</style></head><body><main>
<div class="num">Đề tài chị Hương Phan · Phần của Nhó · 03.12.2026</div>
<h1>8 công trình lưu trú nghệ sĩ và trung tâm sáng tác</h1>
<p>Theo bản ghi 29.11: tìm case để xem site, hình khối, cách khai thác bản địa, không gian lưu trú, khối công năng, rồi rút thành thư viện cho nhiệm vụ thiết kế.</p>
<p><small>Cách đọc: phần mô tả lấy từ các nguồn ghi cuối mỗi công trình. Khung “Nhận xét của Claude” và bảng thư viện công năng là phần mình tự tổng hợp, suy luận. Số liệu không có thì để trống, không ước đoán.</small></p>
<nav><a href="#xephang">Xếp hạng</a>{nav}<a href="#chatgpt">Gợi ý từ ChatGPT</a><a href="#sosanh">So sánh</a><a href="#thuvien">Thư viện công năng</a></nav>
{rank}
{"".join(sec(i,p) for i,p in enumerate(P,1))}
<section id="chatgpt"><h2>Bổ sung: 6 công trình ChatGPT gợi ý, đã đối chiếu</h2><p><small>Phần “Đối chiếu” là kết quả Claude tra lại; ý chưa nêu trong đó chưa chắc đã được kiểm chứng.</small></p>{gpt}</section>
<section id="sosanh"><h2>So sánh nhanh</h2><div class="scroll"><table><tr><th>Công trình</th><th>Nước</th><th>Loại</th><th>Ý chính</th></tr>{cmp}</table></div></section>
<section id="thuvien"><h2>Thư viện công năng đề xuất</h2><p><small>Claude tự tổng hợp từ 8 case, chưa có diện tích; cần đối chiếu tiêu chuẩn khi lập nhiệm vụ thiết kế.</small></p><div class="scroll"><table><tr><th>Cụm</th><th>Không gian</th><th>Tham khảo từ</th></tr>{librows}</table></div></section>
</main></body></html>'''
open('/home/claude/art/index.html','w').write(page)
print(len(page))
