# PHIFA CARD ATELIER — MILESTONE 2
## Advanced Editing, Expanded Design Library and AI Design Assistant

Continue developing the EXISTING Phifa Card Atelier application.

The current implementation of editable elements, logo upload, Christmas decorations, saved designs and PDF generation is a good foundation.

Do not rebuild it.

### OBJECTIVE

Turn the existing application into a more capable card design studio.

The three priorities are:

1. Expand the available design elements and decorations.
2. Give users much greater control over editing and arranging elements.
3. Introduce an AI Design Assistant that can automatically create attractive, fully editable card designs.

### PART 1 — EXPAND THE DESIGN LIBRARY

Expand the existing decoration library substantially.

Include:
- More Christmas illustrations and decorations.
- New Year elements.
- Floral and botanical elements.
- Birthday decorations.
- Wedding and anniversary elements.
- Elegant borders, frames and corner decorations.
- Geometric patterns and backgrounds.
- Ribbons, ornaments, badges and decorative shapes.
- Additional artistic illustrations.

Create original, consistent-quality vector assets where possible.

Organize assets into searchable categories and collections.

Allow users to:
- Preview elements.
- Add them to a card.
- Recolor supported elements.
- Resize, rotate and reposition them.
- Save frequently used elements.
- Reuse their own uploaded assets.

Do not remove the existing Christmas collection.

### PART 2 — ADVANCED EDITING

Improve the current Elements editor.

Add:
- Multi-select.
- Group and ungroup.
- Align left, right, center, top and bottom.
- Distribute elements evenly.
- Snap-to-center and snap-to-guides.
- Visual margin and safe-area guides.
- Precise X/Y position and width/height controls.
- Better typography controls.
- Text color and styling options.
- Element duplication.
- Layer management.
- Lock and unlock.
- Bring forward, send backward, bring to front and send to back.
- Undo and redo for all editing operations.

Make the editor easy to use without overcrowding the interface.

Preserve the existing front, back and inside editing workflow.

### PART 3 — AI DESIGN ASSISTANT

Introduce a new AI Design Assistant inside the existing application.

The user should be able to describe the card they want in natural language.

Examples:
- Create an elegant Christmas card with gold decorations and a large tree.
- Make a modern minimalist Christmas card with plenty of white space.
- Create a colorful birthday card for a child.
- Design a sophisticated New Year greeting with gold typography.

Allow the user to specify:
- Occasion.
- Design style.
- Preferred colors.
- Decorations.
- Message or text.
- Logo usage.
- Overall design mood.
- Preferred layout.

### AI DESIGN GENERATION

The AI should generate multiple design proposals, preferably 3–5 variations.

IMPORTANT TECHNICAL REQUIREMENT:

Do not generate a single flattened card image and use it as the complete design.

The AI must compose designs using the application's existing editable element system.

A generated design should contain separate objects such as:
- Text elements.
- Decoration elements.
- Logo references.
- Background elements.
- Borders and frames.

Each object must remain independently editable after generation.

Use the existing card element model and rendering pipeline wherever possible.

The AI should determine:
- Element selection.
- Element placement.
- Element sizing.
- Rotation.
- Layer order.
- Color combinations.
- Typography hierarchy.
- Visual balance.
- Spacing and alignment.

Use a structured, validated design representation rather than allowing AI output to directly modify application code or execute arbitrary markup.

### AI INTERACTION

After generating proposals, allow the user to:

- Preview each proposal.
- Select a preferred design.
- Apply it to the current card.
- Generate alternative proposals.
- Shuffle decorations.
- Replace an individual decoration.
- Ask AI to improve the layout.
- Ask AI to make the design more elegant, simpler, more colorful, etc.
- Keep the current text and logo while changing the decorations.
- Lock certain elements so AI cannot modify them.

Provide a Surprise Me option that automatically creates an interesting design using the available library.

Never silently overwrite an existing saved design.

Always provide a way to undo AI changes.

### PART 4 — DESIGN QUALITY

The AI must follow basic professional graphic design principles:

- Good visual hierarchy.
- Balanced composition.
- Consistent typography.
- Appropriate whitespace.
- Readable text.
- Proper contrast.
- Consistent color palettes.
- Correct margins and safe printing areas.

Do not randomly scatter decorations across the card.

The AI should produce designs that look intentionally composed and ready for printing.

### PART 5 — FUTURE BULK PERSONALIZATION

Keep the architecture compatible with the future feature where users upload Excel or Word files containing names and personal messages.

Support reusable placeholders such as:

{{name}}
{{message}}

Do not implement the complete bulk-generation feature in this milestone.

### PART 6 — PDF AND DATA COMPATIBILITY

All generated designs must work with the existing preview and PDF export systems.

Preserve:
- Existing saved designs.
- Existing logo library.
- Existing card templates.
- Existing print dimensions.
- Existing fold configurations.
- Existing duplex printing.
- Existing PDF quality.

Ensure that AI-generated designs are saved and restored correctly.

### IMPLEMENTATION RULES

Before coding:
1. Inspect the current implementation.
2. Identify the existing element data model.
3. Identify the current rendering and PDF pipelines.
4. Identify available AI integration options in the existing project.
5. Propose the smallest safe implementation.

Do not introduce unnecessary backend infrastructure or paid services without explaining why they are needed.

Implement in manageable stages and test each stage.

### ACCEPTANCE CRITERIA

The milestone is complete only when:

1. The expanded decoration library works.
2. Advanced editing controls work.
3. AI can generate multiple design proposals.
4. Generated designs contain independently editable elements.
5. Users can modify AI-generated designs manually.
6. AI cannot overwrite existing saved designs without approval.
7. Generated designs export correctly to PDF.
8. Existing cards and saved designs continue working.

At the end, report changed files, build results, test results, known limitations and the next recommended milestone.
