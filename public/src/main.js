// Quien tenga en caché la página vieja (se sirvió con caché de un año) pide este archivo.
// Lo mandamos a la página nueva con otra dirección, que su navegador no tiene guardada.
// La página nueva no carga este archivo; el `if` corta el bucle si igual llegara aquí.
if (!location.search.includes('v=3')) location.replace('/?v=3');
