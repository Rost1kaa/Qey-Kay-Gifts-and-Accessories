-- Seed only categories.
-- Products and product_images are intentionally NOT seeded.

insert into public.categories (id, name_ka, slug, parent_id)
values
  ('11111111-1111-4111-8111-111111111111', 'საყოფაცხოვრებო ნივთები', 'sakopatsxovrebo-nivtebi', null),
  ('11111111-1111-4111-8111-111111111112', 'სუფრა', 'supra', '11111111-1111-4111-8111-111111111111'),
  ('11111111-1111-4111-8111-111111111113', 'ჭიქა', 'chika', '11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222221', 'აქსესუარები', 'aqsesuarebi', null),
  ('22222222-2222-4222-8222-222222222222', 'შარფი', 'sharfi', '22222222-2222-4222-8222-222222222221'),
  ('22222222-2222-4222-8222-222222222223', 'ჩანთა', 'chanta', '22222222-2222-4222-8222-222222222221'),
  ('33333333-3333-4333-8333-333333333331', 'ხელნაკეთი სუვენირები და ნახატები', 'xelnaketi-suvenirebi-da-naxatebi', null)
on conflict (id) do update set
  name_ka = excluded.name_ka,
  slug = excluded.slug,
  parent_id = excluded.parent_id;
