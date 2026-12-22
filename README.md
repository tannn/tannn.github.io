# Tanner Marino

This is the Jekyll source for [tannermarino.com](https://tannermarino.com). The GitHub Actions workflow builds and deploys pushes to `master`.

## Run locally

With Ruby 3.3 and Bundler installed, run `bundle install` and then `bundle exec jekyll serve`. Open [localhost:4000](http://localhost:4000/). Use `bundle exec jekyll build` to generate the static site in `_site/`.

## Update the site

- Add Markdown in `_posts/` using the existing date and slug convention. The homepage features the three newest posts. The Writing page indexes all posts by title, date, category, and tag.
- Set `header.teaser` (and optionally `header.image_description` or `header.og_image_alt`) in a post’s front matter for its 16∶9 cover image and Open Graph alt text. The homepage uses the default site image for posts without a cover.
- Edit the introduction in `_layouts/home.html`, the biography in `_pages/about.md`, and navigation in `_data/navigation.yml`. Contact links come from `_config.yml`.
- The shared layout lives in `_layouts/coast.html`. Styles, interactions, and artwork live in `assets/css/coast.css`, `assets/js/coast.js`, `assets/js/waves.js`, and `assets/images/coast/`. Fonts and licenses are in `assets/fonts/`.

## Credits

Metadata and analytics partials (`_includes/seo.html`, `_includes/schema.html`, and `_includes/analytics.html`) are adapted from [Minimal Mistakes](https://github.com/mmistakes/minimal-mistakes) (MIT License, see `LICENSE`).
