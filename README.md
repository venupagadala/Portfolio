# Portfolio

Source for my personal site, **[venupagadala.github.io/Portfolio](https://venupagadala.github.io/Portfolio/)**.

I'm Venu Pagadala, a senior AI full stack engineer (frontend focused) working on the HD Supply / Home Depot storefront: React and Next.js up front, Go services behind it, and LLM features including RAG-backed content recommendations.

## Stack

- **React 18 + TypeScript**, bootstrapped with Create React App
- **Sass** for styling, with light and dark themes that follow the system setting
- **libphonenumber-js** for phone validation in the contact form
- **Jest + React Testing Library** for component tests
- **GitHub Pages** for hosting, deployed with `gh-pages`

The contact form posts to a small Node.js/Express service ([Portfolio-backend](https://github.com/venupagadala/Portfolio-backend)) hosted on Render, which sends mail through the Resend API.

## Layout

```
public/          index.html (meta and Open Graph tags), og-image.png, sitemap.xml
src/data/        resume.ts: every piece of content on the site lives here
src/components/  one component per section (hero, experience, work, skills, contact)
src/assets/      styles, logos and images
```

To update content, edit `src/data/resume.ts`. Components only render what is there.

## Run it

```bash
npm install
npm start          # dev server on http://localhost:3000
npm test           # component tests
npm run deploy     # build and publish to GitHub Pages
```
