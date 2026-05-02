# Space Cadet Game Area Topology

## Scope
- Capture only the game-area clone from the label row through the controls section.
- Exclude breadcrumbs, About, Tips & Strategy, Related Guides, sidebar metadata, Similar Games, and footer.

## Section Order
- Label row
- Title block
- Subtitle block
- Game shell slot
- Controls section

## Layout Facts
- The centered content column is constrained by `max-w-6xl`.
- The game shell slot renders either the desktop shell or the mobile warning card, never both at once.
- The desktop reference keeps the shell and the controls as two separate vertical blocks.
- The controls section sits below the shell with `8` key/action mappings.
- The fullscreen trigger is an absolute control anchored inside the shell.

## Interaction Model
- Desktop renders the embedded game immediately.
- Mobile starts with the shell-owned warning card in the shell slot.
- Pressing `Try Anyway` swaps the warning card for the embedded game in the same slot.
- Fullscreen is triggered from the shell control, not from inside the iframe.
