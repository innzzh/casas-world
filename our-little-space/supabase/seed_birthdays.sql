-- Casa's World: isi awal ulang tahun warga Casa
-- Jalankan SETELAH add_birthdays.sql. Aman dijalankan ulang (nama yang sudah ada dilewati).
insert into public.birthdays (name, day, month)
select v.name, v.day, v.month
from (values
  ('Kak Keju', 8, 9),
  ('Ka Bek', 10, 6),
  ('Jet', 23, 1),
  ('Mima', 5, 10),
  ('Fa', 9, 5),
  ('Adel', 30, 8),
  ('ZR', 15, 5),
  ('Yaps', 4, 2),
  ('Dip', 5, 3),
  ('Anan', 7, 12),
  ('Al', 6, 5),
  ('Wilo', 9, 1),
  ('Sonya', 23, 11),
  ('Marlo', 1, 9),
  ('Bil', 24, 12),
  ('Pip', 5, 12)
) as v(name, day, month)
where not exists (select 1 from public.birthdays b where lower(b.name) = lower(v.name));
