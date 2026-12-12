-- Wish dari Google Form "1000 Jam Casa's World" (kolom pesan & kesan saja).
-- Tanpa nama atau identitas pengirim. Jalankan SEKALI di Supabase > SQL Editor setelah schema.sql.

-- Wish dari form ini ada yang panjang; batas tabel dinaikkan ke 5000 karakter.
-- Wish baru dari website tetap dibatasi 500 karakter oleh policy "public submit anonymous wishes".
alter table public.wishes drop constraint if exists wishes_body_check;
alter table public.wishes add constraint wishes_body_check check (char_length(body) between 1 and 5000);

insert into public.wishes (body, created_at, approved, likes) values
  ($w$seneng aja pny kelwarga baru?$w$, '2026-03-26T22:00:31+08:00', true, 0),
  ($w$semoga sehat selalu, selalu menghibur dan makin tambah kayaaa$w$, '2026-03-26T22:04:03+08:00', true, 0),
  ($w$Anu apa.. aku gak dari awal bgt ikut, jd mungkin kurang nyatu bgt, tp aku coba buat ngebaur jd kadang coba nimbrung , overall oke, tp ingin lebih dekat mungkin ? Kalau bisa ! 🙏🏻 , Soal nya bbrp minggu terakhir lebaran gak ngikutin krn lg berduka but makasih sudah menerima ku hadir diantara kalian .. aku jd nambah temen.. lopp kalian seru seru bgt diliat liat ..$w$, '2026-03-26T22:08:36+08:00', true, 0),
  ($w$seneng, aku dibaikin mulu, dirumah gpernah digituin soalnya$w$, '2026-03-26T22:13:43+08:00', true, 0),
  ($w$Seruuu!!! Dan kakak kakak disini baikk eyy wkwkwkwkwk. Thankss banget buat casa intinya pokoknya maknanya lahhh
Sehatt sehatt teruss warga wargaa casaa yang anjay mabar slebewww anjazzz$w$, '2026-03-26T22:23:00+08:00', true, 0),
  ($w$Seruuu.
Bnyk temen ny lop🤗$w$, '2026-03-26T22:30:17+08:00', true, 0),
  ($w$jangan cepat asing$w$, '2026-03-26T22:32:31+08:00', true, 0),
  ($w$kesan: ternyata kehidupan yang ada di au casa, yang selama ini cuma sekedar fiksi, yang selama ini beberapa orang elu-elukan pengen hidup di bangunan dan lingkungan itu, ada di discord ini.
ga mewah secara fisik bangunan, karena bahkan bangunannya ga ada.
tapi, rasanya mahal karena di aku rasanya kayak pulang.
pesan: banyak kepala dan banyak hati yang interaksi di sini lewat layar, semoga ga ninggalin sakit hati walopun pasti ada yang ga ngenakin hati.
di 1000 jam selanjutnya, 10000 jam lainnya, bahkan ga bisa kehitung lagi, semoga rasanya tetep kayak hari pertama memilih "hidup" di sini.

betah-betah di mana pun kalian lagi denger atau baca ini 🤍$w$, '2026-03-26T22:33:42+08:00', true, 0),
  ($w$pesan nya, semoga bareng bareng terus yaa, makin akrab dan ga sering miskom lagi karna udah 1000 jam, semoga makin pada nurut, makin fomo plss, makin makin dah. Kesan nya, beneran berkesan banget, jadi bagian dari Casa itu ternyata bagian paling baik dalam hidup gue, dapet temen yang ga cuma 1, dapet kakak, dapet adek, dapet banyak banget yg ga gue dapetin irl. Makasii ya udah hadir di hidup guee, makasii udah rame banget, makasii udah selalu care satu sama lain, makasii udah jadi tempat pulang gue, makasii udah jadi hangat, makasii karna ga pernah membedakan siapapun, makasii untuk semua yang udah kita jalanin bareng barengg, buat 3 bocil setan wkwkw makasi udah bikin gebrakan yang gebrak banget inii, makasii udah mau menciptakan hal baru di casa, mulai dari game, sampe gebrakan yang gatau selanjutnya apa wkwk, makasii untuk semua warga Casa jugaaa, sehat dan bahagia selalu kitaa🤍🤍🤍🤍$w$, '2026-03-26T22:34:30+08:00', true, 0),
  ($w$Gue sangat bersyukur dan seneng banget ada dc ini. Thank you buat keju, ajra, bebek yang udah bikin tempat ngumpul ini. Jujur, awalnya gue gak expect kalau akan sedeket dan jadi sesayang ini wkwkwkwk
Disini tuh beneran kaya tempat pulang, tempat gue ketemu banyak orang baik, tiba tiba punya banyak kaka, adek. Terus gue kaya beneran selepas itu sama kalian, cuma disini gue bisa ngobrol ngawang gajelas tapi tetep seru, cuma disini org tidur tuh kaya gaboleh??? Tingkahnya tuh semua banyak bangettt tapi tuh lucu gitu semua. Makasih juga udh bikin ramadhan kemarin seru banget!! Gue selalu berdoa semoga kalian semua yg disini bisa nemuin banyak kebahagiaan dihidup kalian, bisa sehat terus, dan kalau emg lagi gabaik baik aja, kalian bisa pulang kesini dan ketemu kita semua yang akan ada buat satu sama lain. Gue berharap ini semua gak berlalu begitu saja dengan cepat, semoga masih ada kita di ramadhan tahun depan. Tapi, kalau nanti waktu itu tiba, semoga semua kenangan ini jadi kenangan manis buat semuanya. Sehat, bahagia dan sukses ya kalian semua. Gue beneran bakalan kangen sama semua rutinitas ini. Baru kali ini gue suka sama sebuah rutinitas bahkan selalu nunggu ada gebrakan apalgi di setiap harinya. Sayang warga dc casa🫶🏻$w$, '2026-03-26T22:41:06+08:00', true, 0),
  ($w$SELAMAT 1000 JAM SEMUA!!!!🥳😎
makasih udah masuk ke hidup gua yg ga seberapa ini. udah jadi pendengar, ngasi hal" baru ya kadang aneh si tapi oke bisa diterima👍🏻, suka ngaduan, suka pada ijin buat makan mi/minum kopi, main game yg banyak itu, begadang sampe pagi padahal paginya ada kegiatan dan lainnya
semoga kita slalu sehat, bahagia dan hal" baik slalu dateng ke kita semua. kalo hari ini ngerasa harinya buruk semoga besok jadi hari yg baik
jangan lupa kita pernah ada dibangunan casa yg ga nampak ini tapi kita ngerasa punya rumah lain disini
LOVE BESARRRR KAKAK" ADEK" TEMAN" GWEHHH🤍🖤$w$, '2026-03-26T22:44:24+08:00', true, 0),
  ($w$Ga expect sih, beda-beda orang tapi bisa se-random ini wkwk. Isinya yapping, ngawang pas ngantuk, plus drama lucu yang bikin ngakak terus 😭

Semoga ga cuma jadi kenangan. Jangan ilang, tetep random bareng lagi. Next time wajib lebih chaos 😆$w$, '2026-03-26T22:47:09+08:00', true, 0),
  ($w$Hahaha sejujurnya bukan tipe yang word of affirmation tapiiii, makasi banyak casa karena udah nyiptain ruang dengan penuh rasa nyaman walaupun bentuk bangunannya ngga nyata tapi rasa hangatnya terasa. Padahal dulu asbun doang di space casa ngajak mabar game, taunya dibuatin DC serapih ini (makasi banyak ya ajra) dan jadi tempat buat sebagian orang "akhirnya merasa pulang". Beberapa hari baru gabung, ternyata kita semua berisik, pace obrolannya secepet itu, tapi juga ada muncul perasaan yang mungkin bisa dibilang "kosong". Soalnya udah mikir bgt "ini kalo beneran nanti bubar, ngga serame kaya biasanya, berarti kenyamanan yg selama ini dirasain bakal udahan ya? Berarti bukan cuma bangunannya aja yang ngga nyata tapi kelamaan ruang yang bikin nyaman juga hilang ya?". Tapiiii, kalo dipikirin terus rasa sedihnya ga abis jadiii yauda nikmatin yang sekarang lagi jalanin. Terusss karena banyak ga nemuin rasa nyaman di rl dan nemuinnya disini akhirnya beberapa part au casa itu cukup relate. Akhirnya ngerasain "oh gini ya rasanya dicariin" "oh gini ya rasanya dilarang minum kopi sampe nurut banget" Soalnya dari dulu gaada yang nyariin walaupun tiba-tiba ngilang, gaada yang larang minum kopi kecuali dokter, tapi tetep bandel soalnya kaya belum kapok. Tapi, karena casa dan ada yang larang rasanya beda, mau nurut walaupun emang sebelumnya udah berenti ngopi. Karenaa casaa juga, akhirnya aku ga butuh platform musik apapun, karena cukup join karaoke casa bisa denger banyak lagu dari berbagai genre tanpa ada iklan, sampe yang tadinya gatau lagunya jadi tau, sampe akhirnya juga nemu lagu favorit baru. Cuma disini juga aku nemuin temen ngobrol yang kayanya 24/7 ya hahaha, voice sampe pagi, dibangunin sahur, main game, bobo di voice, ditanyain bukpus apaa dan masih banyak hal yang dilaluin setiap orangnya disini. Rasanyaaa, casa juga jadi salah satu tempat bagi beberapa orang termasuk aku yang akhirnya ngerasa di dengerin dengan baik ceritanya padahal kenal deket aja belum tentu, ketemu langsung apalagi dan sebenarnya punya tempat lain juga buat cerita tapi rasanya beda, ngerti kan? Tapi jujur, kadang cerita sama orang kita ngga kenal di rl lebih lepas dan merasa aman. Belum lagi heboh kalo ada goget, daget, shoget. Rasanya beneran hepi banget kalo pada heboh ada yang dapet dan ada yg ngga, ada juga yg misuh karena sinyal, ada juga yg mendadak download apk nya, kayaaaa "ko ada orang sebaik iniii yaaaa?". Sehat-sehaat dan lancar rezekinya ya semuaaa🫶

Makasiii banyak casa, udah nemenin tumbuh bareng sama au casa. Aku yg tadinya masih semester 5/6 pas awal baca, lewatin struggle nya penelitian, skripsi sampe wisuda, terus sekarang udah kerja. Beneran nemenin di banyak fase aku pas lagi struggle dan seneng. Makasi banyak ya🫶🫶$w$, '2026-03-26T22:48:12+08:00', true, 0),
  ($w$Pesan : terima kasih untuk your majesty keju dan ka bebek yang udah bikin cerita sangat amat keren ini yang bisa bikin kita semua jadi satu di dc (ka azra makasih atas dc nya) yang rame dengan segala kegiatannya, pokoknya makasih banget untuk rasa bahagia dan haru ini karna dari casa bisa kenal dengan orang orang hebat dengan segala ceritanya, terima kasih juga untuk warga casa yang selalu bertingkah random dan asbunnya yang selau bikin ketawa sampai di ceng cengin orang kantor dikira lagi chattan sama someone, dan terakhir terima kasih untuk para bocil keren ajaib yang selalu punya gebrakan untuk menyatukan kita semua, makasih keseruan chat, voice, riset games, gform ini dan effort nya untuk selalu menjadi keren ini 🫶🏻🫶🏻🫶🏻
Kesan : Jujur kagum dan bangga dengan kalian semua yang sangat welcome untuk orang baru, selalu seru dan berisik, Aku kaya yang fomo untuk ga ketinggalan satu chat, pembahasan ataupun game yang lagi dimainkan tapi ternyata tetap ketinggalan banyak HAHAHA. Dan aku sangat bersyukur dikenalkan dengan kalian semua disini, obat dari rasa kesepian, cape kerja, cape dengan kegiatan irl ternyata kalian penyembuhnya dan semoga selalu begitu ya. Aamiin
Pesan : harapannya semoga dc casa selalu seru sampai nanti nanti, karna pas denger ka keju bilang kalo dulu ada grup line terus ga aktif lagi tuh langsung mikir ini dc gimana nantinya? terus langsung feeling blue dan berdoa dc bakal awet sampe nanti huhuhu. Pokoknya selalu sehat dan bahagia untuk kita semua dan seru selalu untuk semua kegiatan casa ini. LOVE BESAR UNTUK CASA 🫶🏻🫶🏻🫶🏻🥰🥰🥰🥰🫰🏻🫰🏻🫰🏻🫰🏻🫰🏻$w$, '2026-03-26T23:19:05+08:00', true, 0),
  ($w$hi panitia , jujur ini adalah saat yang tepat buat yapping bcs kl ngomong suka belibet. kayanya ak sering menyampaikan pesan lewat mica, rn ak menyampaikan pesan lewat kalian. tengs ya all udah jadi temen online yang amat sangat rame, jujur selama puasa kl ak ngantuk pasti buka dc. kalian juga pasti tau ini kali pertama aku download dc dan main game, jadi kadang terlihat kampungan. so sorry ya. ya pokoknya terimakasih sudah jadi first experience with a fun online friendship, gausa panjang-panjang males nulis. ini gfrom tu bikin pusingnya 11 12 sama kuis ya kl kalian mau tau. dan kl ini isinya agak ngaco, maklumin aja. ak sayangnya beneran meskipun isi gfrom asal-asalan. mau terima kasih juga buat pendiri casa, sehat selalu dan semoga langkah baikmu disertai orang baik lainnya. terima kasih kesemua warga casa, doanya sm aja. and last but not least panitia acara, so proud of you, every move you make is a core memory for all of us, warga dc. selalu jadi panitia kita ya, panitia casa 500, 700, 1000, 1500, 2000, 2500, 3000 ily by Stephanie Poetri. udah, terima kasih.$w$, '2026-03-26T23:35:36+08:00', true, 0),
  ($w$apa yaa, banyak sih
lebih ngerasa rame aja, terus ga nyangka aku bisa join sampe 1 bulanan lebih dan tetap rame selalu ada hal baru, banyak teman buat sharing tentang apapun bahkan hal konyol yang ga masuk akal, contohnya gasadar tiba-tiba karoke di room karoke selama 1 jam an (itu aku aja sih yang oon, sadar diri aku) pun bisa diterima dan direspon dengan para penghuni yang lain.
beberapa kadang suka sharing suka duka hidupnya tanda bahwa memang DC casa ini tempat yang menurut dia aman dan nyaman saat dia bercerita, merasa diterima walaupun kadang aku pun jarang bercerita, lebih ke dengerin aja ( soalnya bingung apa yang mau di ceritain, gatau kalau cerita tentang apa dan mulai dari mana hehehe)
anak-anaknya pada supportif semua, walau kadang kebawa arus beneran gambaran OY in real life, Meleng dikit ganti pembahasan, of bentar tiba-tiba pesan dah 200++
rame terus, pada ngajakin main, aku ngerasa nambah warna baru dalam hidup aku.
aku sendiri ga nyangka bisa bertahan sampe 1 bulan lebih ini, biasanya aku kalau join grup ga sampe 1 bulan udah bosen terus no respon habis tu keluar, tapi di DC ini beda banget pengennya tu stay terus (emng jiwa" fomonya ini udah mendarah daging) karena emang seseru ituuuu!!!
aku berharap nantinya DC ini tetap menjadi seperti ini, tetep rame atau mungkin malah nambah membernya, dan pengennya bisa ngerasain meet up langsung sama anak-anak yang lain, tapi ya itulah rumah ayee jauh banget,  ke JKT nonton teater aja kaga pernah, ke JKT lewat doang.
ya semoga yang baca ini bisa ngerti ya apa yang mau saya sampaikan, ini ngetik udah ngalor ngidul ga tau kemana.$w$, '2026-03-27T00:00:44+08:00', true, 0),
  ($w$Kesannya....find another home. Kyk nemuin tempat ternyaman untuk pulang, untuk berkeluh kesah, untuk bahagia dari hari yang dar der dor duarrr. Gak pernah nyangka kalo bakal ketemu sama orang-orang baik ini dari satu cerita au yang partnya beribu-ribu sampe bikin kuis yang kita semua trauma😭😭 tapi apapun itu, aku happy banget bisa interaksi sama kalian semua, bahkan sampe ada bisa ketemu langsung. Kayak ini hadiah dr Allah gitu loh 🥺🥺

Pesannya, apapun itu, kalo ada hal yang mengganjal dihati masing-masing antar siapapun warga wargi, termasuk aku. Jangan sungkan untuk diutarain yaa gess, jangan sampe kita salah paham satu sama lain. Wlpn sampe sekarang kita semua hilang arah tp komunikasi ttp harus baik-baik aja. Semoga seterusnya dan selamanya bisa jadi satu keluarga tanpa ikatan darah yang asik gokil dan seru yaa. LOVEEEE BESAR BUAT WARGA WARGI CASA'S WORLD🤍🤍🤍🤍🤍🤍$w$, '2026-03-27T00:04:22+08:00', true, 0),
  ($w$makasih ya udah mau ramein dc casa padahal bukan penunggu bayaran$w$, '2026-03-27T00:51:59+08:00', true, 0),
  ($w$Terimakasih sudah saling peduli, Awet awet semuanya🫶🏻🫶🏻🫶🏻🫶🏻$w$, '2026-03-27T05:38:29+08:00', true, 0),
  ($w$Halo ih lucu banget kalian makasih Jet, Fa, Nat udah effort bikin gform gini. Seneng banget ada DC casa (karna memang aku maen dc juga dari dulu) maka dari itu semangat banget pas ada DC casa. Setelah join i found happines, loveee banget sama vibes kalian semua. Jujur diumurku yg segini temen RL bisa dihitung jari sebelah. Udah gitu jarang banget ketemu. Biasanya hidupku hanya berputar di kerja, maen game, ngomong sama anak2ku (Soju, Bei, Ujang) di DC casa aku selalu ingin cari tau kalian sedang apa, kalian lagi suka game apa, kalian lagi gimana prasaannya, kalian tidur cukup ga, kalian makan bener ga, kalian lagi kegiatan apa, pokoknya setiap hari tuh aku ingin selalu ku pantau. Aku ga punya adik, tapi makasih ya sudah ajarkan bagaimana rasa kasih sayang ke adik. Love banget kaliann terima kasih sudah ada.$w$, '2026-03-27T12:36:00+08:00', true, 0),
  ($w$hi semua, warga dc casa yg aku hormati & kusayangi, anjay.
terima kasih buat waktunya, buat penerimaannya, buat kehangatannya, buat keramaiannya, buat pelajarannya sepanjang 1000jam pertama ini, asekk more to goooo. rasanya seneng bgt kaya ngekos beneran walaupun di dc doang. kita udah lewatin ramadan & lebaran brg tuh seru bgt gilak. sahur bukpus, saling pap makanan, cerita cerita dari yg seru, sampai yg menyakitkan, tapi kita bisa terima each other dgn sangat baik. semoga kita masih lama ya waktunya. tp kalo udah berakhir, kalian harus tau, kalian udah jadi bagian terindah dari hidupku, yg gabakal aku lupain. aku doain kalian sehat terus, semoga segala sakitnya, susahnya hidup kalian digantikan dgn hal hal indah dari Tuhan. amiin. semoga bahagianya gedeee, kaya rayaa & semua yg kalian impikan, tercapai pada waktu yg tepat. lov besar warga casa <3

special shout-out;
1. buat keju owner casa, terima kasih udah selalu mau ada sama kita, selalu main & temenin kita di dc. walaupun galak (pada waktunya) tp selalu seruuuuu bisa gila gila brg hahahaha
2. buat bebek admin ter-cool, terima kasih udh ada disini (dan di room valo walaupun sendiri)
3. buat ajra gaming, kalo gaada ajra, gaada dc casa yg seru ini. terima kasih ya ajra, we owe you a lot. bahagia selalu!
4. nih paling special karna ini acara mereka. big applause to 3 BOCIL KEREN! z, ffa & mima a.k.a natt. terima kasih ya, effortnya buat bikin dc makin seru. ide idenya yg di luar nurul, tp gapapa kerennn pokoknya! lov bocilsss*emot love besar*

itu aja, sekian, salam sayang dari yg jauhhh tp dekat dihati wlee$w$, '2026-03-27T14:18:26+08:00', true, 0),
  ($w$Disclaimer, gue nimbrung dc casa bukan dari day1 gue join dc nya. Gue berani nimbrung karna ada temen temen yang bilangin “gapapa join aja, ada kita kok”.

Kesan nya:
sebagai kaum introvert + siders, jujur gue lebih sering jadi “penonton setia” daripada “pemain utama” di Casa, kehadiran gue di Casa tuh kayak NPC-ada tapi ga ngaruh ke jalan cerita🤡
Buka dc, baca chat selalu 100++🔥, scroll scroll ketawa sendiri, bingung, terus… yaudah ilang lagi. Hehehe

Tapi walaupun gue lebih sering ngilang daripada muncul, Casa tetep kerasa hangat dengan isinya yg gapernah sepi, selalu ada aja yang mabar, curhat kehidupan, share daily report, sampe ada tim bangunin sahur.

Gue bangunin sahur gapernah, tapi gue sering dibangunin sahur sama orang yang ngebangunin nya beneran sampe gue angkat dan nyautin call dia “bangun” “jangan tidur lagi” “awas aja kalo gabangun” template isi call dia🫵🏻 tengs.

Dari sebelum puasa sampe lebaran ini, Casa tuh ga pernah normal kayaknya, siang bahas kehidupan & masa depan (sok dewasa), malem jadi badut, sahur pada jadi zombie berjamaah, buka puasa jadi ajang flex menu.
Trus gue? tetep di pojokan, jadi penonton premium tanpa subscription🗿

Gue emang jarang ikut nimbrung, sering ketinggalan konteks, bahkan kadang bingung ini lagi bahas apa😭, masuk sesekali, tiba-tiba udah beda topik 8 season. Gue ngerasa lagi nonton series tanpa recap sebelumnya. TAPI ANEHNYA…. tetep ngerasa jadi bagian dari semuanya.

Trus yaa, walaupun gue 90% jadi bayangan, Casa tetep kerasa… oddly comforting. Casa tuh lucu-chaos iya, random iya, fomo iya, asbun iya, event get get segala e-wallet iya, tapi somehow nyaman. Kayak tempat yang ga nuntut lo harus selalu ada, tapi tetep nerima lo tiap kali lo muncul (walaupun cuma “wkwk” doang)

Pesan nya:
Untuk semua warga Casa yang selalu aktif: kalian gila sih, kalian bukan manusia, kalian konten berjalan, energinya ga habis-habis😭 rimspek🫡
Untuk semua siders: kita mungkin jarang keliatan, tapi kita ada… mengamati… menilai… dan kadang ketawa sendiri di balik layar👁️

Harapan gue simpel semoga Casa tetep jadi tempat yang:
1. ga maksa orang buat selalu aktif
2. ⁠tetep rame walau isinya chaos
3. ⁠dan tetep jadi safe place buat yang extrovert overtalkative, yang mid, sampe yang eksistensinya cuma lewat read doang kaya gue “muncul setahun sekali”

Karena pada akhirnya…
walaupun gue jarang ngomong, jarang muncul, dan kontribusi cuma “wkwk” dan “makasih get get nya”. Gue tetep bagian dari Casa. Minimal… secara statistics🤪

Intinya, walaupun gue lebih sering jadi sider, gue tetep ngerasa Casa itu… rumah (yang kadang gue datengin diem-diem terus cabut lagi 🏃‍♀️💨)

Terimakasih DC Casa:
Sebagai introvert yang kontribusinya lebih banyak di tombol “read” daripada “send”,
gue cuma mau bilang: makasih, Casa🤍

Walaupun gue lebih sering:
masuk → liat 100++ chat → scroll → bingung → keluar lagi 🗿
tapi entah kenapa, tetep ngerasa jadi bagian dari semuanya.

Dari sebelum ramadhan sampe lebaran,
gue menyaksikan semuanya… diam-diam… kayak CCTV yang ga pernah dimatiin 👁️

Mabar? jarang.
Diskusi hidup? baca doang.
Sahur? dibangunin… kadang kebangun, kadang engga 😭

Tapi dari semua itu, Casa tetep kerasa hangat—walaupun gue lebih sering jadi bayangan daripada manusia aktif.

Special Thanks untuk BPH (Ka Keju, Ka Bek, Azra) dan panitia (Mima, Fa, Z) :

Jujur ya… gue aja capek baca chat,
gimana kalian yang ngurus semuanya? 😭
Di saat gue:
scroll bentar → pusing → close Discord,
Kalian:
ngelola kegiatan, ngatur orang, mikirin konsep, dan bertahan di tengah chaos yang… ya kita ciptakan bersama 🤡

Sebagai siders, gue mungkin ga keliatan support apa-apa, gue liat kok effort kalian. Serius.

Kalian tuh kayak:
admin kehidupan Casa yang ga pernah AFK.
Dan jujur… kalau ga ada kalian, Casa mungkin udah jadi:
server sepi + chat terakhir “halo” doang 🗿

Intinya:
Gue mungkin bukan warga yang aktif,
ga sering nimbrung, ga sering muncul, bahkan sering ilang tanpa jejak…

Tapi gue liat. Gue baca. Gue ngerasain.

Dan gue tau,
Casa bisa jadi tempat se “hidup” ini karena kalian semua—terutama yang kerja di balik layar.

Terima kasih ya 🤍
dari siders yang mungkin jarang keliatan…
tapi selalu ada di antara “read 100++ messages” 🔥😭$w$, '2026-03-27T14:30:06+08:00', true, 0),
  ($w$em semoga lebih kompak aja gatau gue demi, org org dicasa baek walaupun bandel tengik ya issokelah hehehe. gue bakalan lebihbsering aktifff☺️☺️☺️😭😭$w$, '2026-03-28T01:01:41+08:00', true, 0),
  ($w$first of all makasih ya ka keju dan ka bebek dah bikin au yg keren bgt, bahkan kalo gabut atau nunggu ga update2 itu suka diulang lg dan lg. Azra gaming makasih juga dah bikinin dc yg rapih dan seniat itu??
seneng bgt bisa gabung di dc casa ini, ga nyangka ternyata bisa nyambur melebur disini, padahal awalnya takut kalo join nanti bakal kaya ga di gubris, TERNYATA semuanya beneran welcome bgt bgt bgt, udh senyaman dan se sayang itu sama dc casa dan se isinya, berasa punya kakak yg suka larang2, punya temen seumuran, punya adek yg bisa dilarang larang wkwkkwwk, setiap moment ada masanya, tapi semoga moment disini itu bakal lamaaaaaa bgt bahkan harusnya jgn sampe sepi, makasih juga buat 3 orang keren yg ada dibalik event ini, kalian beneran keren bisa selalu nyatuin kita semua, lanjutin terus ya xixixi, dah ah kepanjangan, love u all🤍🤍🤍$w$, '2026-03-28T14:23:44+08:00', true, 0),
  ($w$haiii semuanya makasi yh udh mau terima gua disni, dr hal konyol sampe semua hal pokoknya anjay. buat 2 admin casa makasii yh udh ciptain au sebagus itu dan sampe beribu part, sering space jg yg jd nya bisa jd tempat berinteraksi kita, sampe ciptain kuis casa yg bikin trauma itu wkwkw, makasi jg udh nge iya in buat bikin dc yg ternyata bisa bikin jadi tempat kita pulang, keluh kesah, izin ngopi, melakukan hal konyol, dan beragam macam tingkah lainnya yg diluarr nalar itu. makasii juga kaajra gamink yg buatin ni dc jd keren gini. berkat adanya ini dc jd punya rutinitas baru yg bikin happy trs, bisa ngerasain juga punya kakak, adek, temen. bisa nanya juga entah itu pertanyaan konyol, ngawang, sampe pertanyaan serius.

gua tau semuanya pasti ada masanya tapi selagi masa kita masih ada kita harus ciptain hal indah yh, biar nanti klo masanya udh abis (jgn sampe plizz) kita bisa tetep inget pas masa” kita di dc ini (alay bgt tp beneran sedih) kalian beneran berhasil ciptain hal indah dihidup gua. sehat-sehat dan bahagia selalu ya warga casa yg budiman. LOVEEE BESARRR🫶🏻🫶🏻🫶🏻🫶🏻$w$, '2026-03-29T11:20:26+08:00', true, 0),
  ($w$1000 Jam yang berkesan, kirain dulu mau 1000 jam itu cuma bercanda. Bahkan sempet nolak harus ngerasa nyaman disituasi ini karena takut ngerasain yang namanya pisah. Tapi ternyata, jadi keseharian yang kalau gak dilakuin ngerasa ada yang hilang. Atau karena aku gampang nyaman ya? atau kalian juga ngerasa gini?

Beneran berasa punya tempat pulang. Banyak hal yang kosong akhirnya berasa punya isi karena kenal sama kalian. Gak nyangka aja sebenernya hal sesepele ajak mabar waktu itu, yang bahkan awalnya gak mau join karena gak main game juga, berujung fomo. Ini tuh kaya hal yang gak di prediksi berujung punya kesan.

Mungkin yang bikin semua ini berasa se berkesan itu bukan karena akan selamanya ada, tapi justru karena ada di waktu yang sama.

Home isn’t a place, it’s casa.$w$, '2026-03-30T19:21:27+08:00', true, 0),
  ($w$Sakit mata gue baca gform inii, tapii

Seru! Bisa ada temen ngobrol baru, bisa jadi bahan gabut kalo lagi gaada kerjaan, bisa jadi tempat yapping, ketemu orang2 keren, belajar dari orang2 kerenn, ketawa karna tingkah konyol warga dc jugaa, asik bisa ketemu kakak2 dan adek2 yang baik bin kocak ini, sehat sehat semua panjang umur sampeee kapan hayo?$w$, '2026-03-30T19:21:42+08:00', true, 0),
  ($w$Kalau di tanya ngerasain apa ya pasti banyak banget tapi aku ngk punya waktu sebanyak itu karena lagi kerja 🥹 Terima kasih ya kalian semua udah jadi ‘rumah’ yang ngk pernah menutup pintunya untuk aku yang dari dulu ngk terlalu merasakan ‘rumah’, rumah yang sebenarnya lengkap tapi ngk lengkap (sebutan aku Tim SAR karena emng berpencar semua ngk ada di tempat yang sama dan ngk pernah lengkap)
Disini aku ngerasain Menjaga (adek”) dan Dijaga (Kakak”) di perhatiin dan itu kerasa hangat banget untuk ukuran ngk pernah ketemu langsung 🥹
 Aku sering berpikir, kayaknya salah 1 alasan aku setuju untuk lahir di dunia mungkin ini, kenal sama kalian semua, karena di tengah gedebak gedebuk nya hidup dan kegiatan yang aku jalanin kalian semua satu satunya tempat di mana aku bisa berhenti sejenak, bernafas dan melupakan semua beban 🥰
 Makasih sekali lagi untuk semua nya dan untuk Casa dan Keju karena udah mengumpulkan semua orang dengan berbagai tingkah ini, sehat” terus semua nya dan semoga nanti kita bisa ketemu semua nya Aamiin hehe
 Udah ah ngk pinter nulis” dan ngungkapin perasaan gini intinya kita semua keren dengan jalannya nya masing” “AKU SAYANG KALIAN SEMUA GUYS” 😘
Aku nulis apa sih maaf guys ngawang dan otaknya kebagi” 🥹🤣$w$, '2026-03-31T12:07:38+08:00', true, 0),
  ($w$hangat bukan tentang perapian, tapi keluarga yg ga sengaja terbentuk ini juga bisa memberikan kesan yg hangat. walaupun ada yg suka nakal tapi semuanya nurut, seneng bgt karena punya banyak adek adek dan kakak yg istimewa.
selamat 1000 jam dc casa tercinta, terima kasih banyak untuk semua yg sudah dilewati bersama, jangan ciptakan asing ditengah hangat ini ya.$w$, '2026-03-31T23:13:45+08:00', true, 0),
  ($w$1000 jam bareng orang² yang awalnya asing itu ternyata bikin banyak hal kerasa ketawa random, capek bareng, sampai momen kecil yang gak bakal keulang. awalnya biasa aja, tapi lama-lama jadi nyaman. ternyata kebersamaan sesingkat itu pun bisa ninggalin rasa yang susah dijelasin. makasi ya, uda jadi bagian dari cerita ini 🤍$w$, '2026-04-01T00:23:17+08:00', true, 0);
