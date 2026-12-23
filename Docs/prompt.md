# PROJECT: PHIFA CARDS — EDITOR ENHANCEMENT

You are working on my EXISTING PHIFA CARDS application.

This is an enhancement project, NOT a rebuild.

## 1. MOST IMPORTANT RULE

Do not reinvent the wheel.

First inspect the entire existing project and understand how its current card editor, templates, preview, saved designs, Firebase integration, and PDF generation work.

Keep the existing architecture and extend it.

**Do not:**
- Replace the existing application with a new implementation.
- Remove or redesign working features unnecessarily.
- Delete existing card designs or saved user data.
- Change existing print dimensions, margins, fold layouts, duplex settings, or PDF quality without a clear technical reason.
- Create a separate Christmas application.

All existing functionality must continue working.

## 2. IMPROVE THE EXISTING EDITOR

I want more freedom when customizing cards.

Improve the existing editing interface with these capabilities:

### Editable elements
- Add text elements.
- Edit existing text.
- Change font, size, color, alignment, and weight.
- Move elements freely.
- Resize elements.
- Rotate elements.
- Adjust opacity where appropriate.
- Duplicate elements.
- Delete elements.
- Bring elements forward or send them backward.
- Lock/unlock elements to prevent accidental movement.
- Provide undo and redo.

### Better positioning
Allow users to position elements precisely on the card.

Provide convenient alignment and positioning controls where possible.

The editor should make it easy to place objects exactly where they belong without fighting the interface.

Keep the interface clean, intuitive, and desktop-friendly, while remaining usable on mobile.

## 3. CUSTOM LOGO UPLOAD

This is an important feature.

I want to upload my own logo and place it ANYWHERE I WANT on a card.

Requirements:
- Upload PNG and JPG images.
- Support transparent PNG logos.
- Support SVG only when safely validated and sanitized.
- Display the uploaded logo in the editor.
- Freely move, resize, and rotate it.
- Adjust opacity.
- Duplicate or remove it.
- Place it on the front, back, or inside pages.
- Preserve its proportions when resizing.
- Allow the logo to be reused in other cards.
- Provide a simple personal assets/library area for uploaded logos.

Do not restrict the logo to a predefined position or a fixed logo placeholder.

The user must control its placement.

Preserve uploaded assets between sessions using an appropriate storage solution. Inspect the existing Firebase configuration first. If Firebase Storage is available or can safely be added, use it with suitable access rules. Do not store large image files as base64 inside Firestore documents.

If a safe persistent storage solution is not available, explain the limitation and implement an appropriate local-first fallback rather than silently losing uploaded assets.

## 4. CUSTOMIZABLE CHRISTMAS CARDS

Add Christmas card designs to the EXISTING card application.

Christmas cards should be selectable alongside the current card designs.

Do not replace existing designs.

Include a collection of Christmas visual elements, such as:
- Christmas trees.
- Snowflakes.
- Stars.
- Bells.
- Christmas ornaments.
- Holly and berries.
- Pine branches.
- Ribbons and bows.
- Wreaths.
- Christmas borders and decorative backgrounds.

These must be editable elements, not permanently baked into the design.

Users should be able to:
- Add and remove decorations.
- Move, resize, rotate, and duplicate them.
- Change their position and layering.
- Add their own text and messages.
- Upload and position their own logo.
- Customize colors and backgrounds.
- Save their customized Christmas card.

The Christmas collection must work with the existing card workflow, including the current front, back, and inside-page editing options wherever applicable.

## 5. PREVIEW AND PDF MUST MATCH

This is a critical requirement.

The existing application has a React-based preview and a separate PDF rendering process.

Any new element must appear correctly in BOTH.

Update the relevant rendering systems so that:
- Uploaded logos appear in the preview and exported PDF.
- Text and decorations appear in the preview and exported PDF.
- Position, rotation, size, opacity, and layering are preserved.
- Transparent images render correctly.
- The exported PDF maintains the existing print quality and dimensions.

Do not implement an editor feature that works only in the preview but disappears from the exported PDF.

Maintain the existing 300 DPI output and current printing behavior.

## 6. SAVE AND RESTORE

Customized designs must remain editable after saving.

Preserve the existing saved-design functionality.

Ensure that the saved design retains:
- Text and formatting.
- Logo references.
- Decoration elements.
- Element positions and dimensions.
- Rotation and opacity.
- Layer ordering.
- Selected card design and layout.

Avoid breaking existing saved designs. Existing records must remain readable even if they do not contain the new properties.

Use safe defaults and backward-compatible data handling.

## 7. FUTURE FEATURE — BULK PERSONALIZED CARD GENERATION

This is NOT the main implementation milestone, but keep it in mind when designing the editor's data structure.

Later, I want to upload an Excel or Word document containing information such as:

| Name | Personal message or quote |
|---|---|
| John | Wishing you a wonderful Christmas |
| Mary | May this season bring you happiness |
| Peter | Best wishes for the New Year |

The application should eventually:
1. Read the uploaded document.
2. Extract names and messages.
3. Let me select a card design.
4. Automatically insert each person's name and message into the appropriate locations.
5. Generate one personalized card per person.
6. Combine all cards into a print-ready PDF.

For example, 25 names should produce 25 personalized cards in one PDF.

The future feature should support both Excel and Word imports if practical.

For now, keep the new editor architecture compatible with reusable text placeholders such as {{name}} and {{message}}. Do not build the complete bulk-import system yet.

## 8. IMPLEMENTATION APPROACH

Work in these stages:

**Stage A — Editor improvements**
- Inspect the current editor.
- Improve element editing and positioning.
- Implement logo upload and placement.
- Implement asset reuse and persistence.

**Stage B — Christmas collection**
- Add Christmas designs and editable decorations.
- Integrate them into the existing card selection and editing workflow.

**Stage C — Export and compatibility**
- Synchronize the React preview and PDF renderer.
- Verify saved-design compatibility.
- Test all existing printing layouts.

Do not stop after creating mockups or a visual demonstration. Implement the actual functionality.

## 9. TESTING AND ACCEPTANCE CRITERIA

Before considering the work complete, verify:

1. Existing card designs still open and work.
2. Existing saved designs still load.
3. A user can upload a transparent PNG logo.
4. The logo can be placed anywhere on the card.
5. The logo remains correctly positioned after saving and reopening.
6. Christmas decorations can be independently edited.
7. Christmas cards can be saved and reopened.
8. Preview and PDF output match.
9. Existing front, back, and inside-page workflows still work.
10. Existing print dimensions and 300 DPI output remain intact.
11. No existing features or user data have been lost.

If something cannot be implemented safely, explain why rather than silently removing or replacing existing functionality.

## FINAL INSTRUCTION

My priority is a better, more flexible version of the application I already have.

I do not want an unnecessary redesign.

I want to retain the familiar workflow, gain much better editing freedom, upload and position my own logo wherever I want, and create beautiful customizable Christmas cards.

Make the application more capable without making it unnecessarily complicated.
