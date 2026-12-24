# Product

<!-- impeccable:product-schema 1 -->

## Platform
web

## Users
Prospective clients, especially people responsible for small businesses or internal teams, who need to replace fragmented spreadsheets, messages, and paper processes with a purpose-built app.

## Product Purpose
The portfolio presents Juan Mattolini's app development work so prospective clients can understand the services, inspect real projects and demos, and start a conversation about an app for their business.

## Positioning
The portfolio shows end-to-end work: design, development, integrations, publishing, and launch materials, with real screens and project-specific explanations rather than abstract service claims.

## Operating Context
Visitors use a public, static portfolio on desktop or mobile. They browse project summaries and case-study pages, try selected demos, and contact Juan by email.

## Capabilities and Constraints
- The site is a static HTML, CSS, and JavaScript project published with GitHub Pages; there is no application server or form-processing backend.
- Existing project detail pages, demos, screenshots, posters, and videos are real portfolio evidence and should remain usable.
- The contact email is `mattolinijuansebastian@gmail.com`. A browser form may validate input and prepare a message in the visitor's email application, but it cannot send or store submissions itself.
- No verified education history, career dates, public location, social profile URLs beyond the GitHub account, or skill proficiency ratings are present in the repository. Do not invent these facts.
- The user requested a warm neutral palette (cream, beige, grays, black, white) with bold contrasting colors, an animated 3D portfolio, and accessible responsive interactions.

## Brand Commitments
- Use the name Juan Mattolini and preserve the portfolio's Spanish-language voice, including its informal Argentine voseo.
- Preserve factual project content and the original project media.
- Respect keyboard access, reduced-motion preferences, mobile input, and light/dark system behavior where appropriate.

## Evidence on Hand
- `index.html` contains the service description, nine project summaries, technology list, and work process.
- The project detail pages and `demos/` contain additional project information and runnable demos, including the static PulsoFlota panel, which simulates its API responses in the browser with fictional fleet data and no credentials, and Cochera, a fictional vehicle-booking demo whose state lives entirely in `localStorage` with no network requests.
- `capturas/`, `posters/`, and `videos/` contain project media; `/capturas/pulsoflota-*` and `/capturas/cochera-*` are captures of the public demos with fictional fleet data.
- `logos/` contains the existing technology marks.
- A GitHub project repository is available at `https://github.com/juanmattolini/portfolio`.
- No education or public-location evidence is on hand; no dedicated social links or form backend are configured.

## Product Principles
- Demonstrate actual work before making claims.
- Make the service and a useful next action clear to prospective clients.
- Keep project details and live demos easy to reach.
- Use motion to deepen the showcase without blocking comprehension or access.
- Be explicit about what a static site can and cannot do.

## Accessibility & Inclusion
Interactive features must work with a keyboard and touch, expose clear focus states, and respect `prefers-reduced-motion`. Preserve semantic HTML and responsive layouts.
