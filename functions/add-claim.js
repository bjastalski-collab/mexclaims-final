// Plik: functions/add-claim.js

export async function onRequest(context) {
  // Akceptujemy tylko metodę POST
  if (context.request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    // Bezpiecznie pobieramy nasze sekrety z panelu Cloudflare
    const IMG_BB_API_KEY = context.env.IMG_BB_API_KEY;
    const FIREBASE_DATABASE_URL = context.env.FIREBASE_DATABASE_URL;
    const FIREBASE_DATABASE_SECRET = context.env.FIREBASE_DATABASE_SECRET;

    const formData = await context.request.formData();
    const imageFile = formData.get('image');

    // 1. Wysyłamy obraz na ImgBB
    const imgbbFormData = new FormData();
    imgbbFormData.append('key', IMG_BB_API_KEY);
    imgbbFormData.append('image', imageFile);

    const imgbbResponse = await fetch('https://api.imgbb.com/1/upload', {
      method: 'POST',
      body: imgbbFormData,
    });
    
    if (!imgbbResponse.ok) throw new Error('Image upload failed.');
    const imgbbResult = await imgbbResponse.json();
    const imageUrl = imgbbResult.data.display_url;

    // 2. Przygotowujemy dane do zapisu w Firebase
    const newClaim = {
      amount: Number(formData.get('amount')),
      xAccount: formData.get('xAccount'),
      postUrl: formData.get('postUrl'),
      comment: formData.get('comment'),
      imageUrl: imageUrl,
      timestamp: Date.now(),
      upvotes: 0,
      downvotes: 0,
    };

    // 3. Zapisujemy dane do Firebase za pomocą prostego adresu URL (REST API)
    const firebasePostUrl = `${FIREBASE_DATABASE_URL}/claims.json?auth=${FIREBASE_DATABASE_SECRET}`;
    
    const firebaseResponse = await fetch(firebasePostUrl, {
      method: 'POST',
      body: JSON.stringify(newClaim)
    });

    if (!firebaseResponse.ok) throw new Error('Failed to save data to Firebase.');

    return new Response(JSON.stringify({ message: 'Claim added successfully' }), { status: 200 });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}