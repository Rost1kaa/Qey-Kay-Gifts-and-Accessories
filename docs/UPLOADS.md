# UPLOADS

## მიმდინარე რეჟიმი
- პროდუქტის სურათები იტვირთება **Supabase Storage**-ში.
- endpoint: `POST /api/uploads/image`
- bucket: `product-images`
- path: `products/yyyy/mm/<uuid>.<ext>`
- პასუხი: `{ "url": "<publicUrl>", "path": "<objectPath>" }`

## ვალიდაცია
- ტიპები: `image/jpeg`, `image/png`, `image/webp`
- მაქსიმალური ზომა: `5MB`
- endpoint მხოლოდ ადმინისთვისაა ხელმისაწვდომი.

## საჭირო ENV
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

თუ bucket `product-images` არ არსებობს, სერვერი დააბრუნებს გასაგებ შეცდომას.

## UX ნაკადი
1. ადმინი ირჩევს ფაილს პროდუქტის ფორმაში.
2. frontend აგზავნის `multipart/form-data` payload-ს (`file` ველი).
3. backend ატვირთავს ფაილს Supabase Storage-ში.
4. მიღებული `url` ინახება `product_images.url` ველში.

## Vercel compatibility
- ეს მიდგომა სრულად თავსებადია Vercel-თან, რადგან ფაილი ინახება გარე object storage-ში და არა ლოკალურ დისკზე.
