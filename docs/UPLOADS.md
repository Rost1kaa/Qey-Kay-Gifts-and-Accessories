# UPLOADS

## მიმდინარე რეჟიმი
- პროდუქტის სურათები იტვირთება **Cloudinary**-ში.
- endpoint: `POST /api/uploads/image`
- folder: `products`
- პასუხი: `{ "url": "<secure_url>", "public_id": "<cloudinary_public_id>" }`

## ვალიდაცია
- ტიპები: `image/jpeg`, `image/png`, `image/webp`
- მაქსიმალური ზომა: `5MB`
- endpoint მხოლოდ ადმინისთვისაა ხელმისაწვდომი.

## საჭირო ENV
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

## ოპტიმიზაცია
- ატვირთვისას გამოიყენება Cloudinary transformation:
  - `quality: auto`
  - `fetch_format: auto`
- frontend rendering-ში Cloudinary URL-ები დამატებით ოპტიმიზდება ზომისთვის (`w_*`, `c_fill`, `q_auto`, `f_auto`).

## UX ნაკადი
1. ადმინი ირჩევს ფაილს პროდუქტის ფორმაში.
2. frontend აგზავნის `multipart/form-data` payload-ს (`file` ველი).
3. backend ტვირთავს Cloudinary-ში.
4. მიღებული `url` ინახება `product_images.url` ველში.

## Vercel compatibility
- ეს მიდგომა სრულად თავსებადია Vercel-თან (არ იყენებს ლოკალურ filesystem-ს).
