import { defineConfig } from 'astro/config';

// Adres i podkatalog ustawia GitHub Pages podczas budowania, także po podpięciu własnej domeny.
export default defineConfig({
  site: process.env.SITE || 'http://localhost:4321',
  base: process.env.BASE || '/',
  trailingSlash: 'ignore',
});
