# CIFLord Web

Serverless browser application for CIF reporting, average calculations, geometry-parameter analysis, interatomic distance analysis, disorder-model summarisation, and ORTEP-style SVG structure plotting with XYZ coordinate export.

## Start

Open `index.html` directly in a browser.

No local mini server is required.

The application runs fully client-side. CIF files are read locally in the browser and are not uploaded anywhere.

**Live demo (GitHub Pages):** https://radi0sus.github.io/ciflordg-web/

## Scope

This web version provides the useful analysis, reporting, and visualisation parts of the original desktop application:

- CIF loading by file picker or drag and drop
- project files (`*.ciflord.json`): save and reopen a whole session, see "Project files"
- Diamond 3 documents (`*.diamdoc`, read only): structure, drawing style and orientation, see "Diamond documents"
- SHELX files (`*.res`, `*.ins`, read only): structure and refinement summary, see "SHELX files"
- Structure picker for CIF files containing several structures (multiple `data_` blocks), with formula preview per structure
- CIF parsing of data items and `loop_` blocks
- Extraction of atom sites
- Extraction of symmetry operations
- Extraction of bond lengths from CIF geometry loops
- Coordination distances from `_geom_contact` (for example K···C of η⁶ arenes) that are missing from `_geom_bond`, with the CIF values and e.s.d.s
- Extraction of bond angles from CIF geometry loops
- Selection and filtering by element or atom
- Optional filtering of independent entries only
- Optional filtering of bond angles by middle atom only
- HTML preview of crystallographic report data
- Standalone HTML report export with embedded CSS and inline SVG figures
- Average calculations for bond lengths, interatomic distances, and bond angles
- Geometry-parameter calculations from CIF geometry bonds
- Continuous Shape Measures (CShM) for coordination numbers 2–6
- Coordination descriptors such as τ₄, τ₄′, τ₅, and coordination polyhedron volume
- Octahedral distortion parameters for CN 6 (d_mean, ζ, Δ, Σ, Θ, Θmin, Θmax), implemented as in [OctaDist](https://github.com/OctaDist/OctaDist)
- Ring detection (5- and 6-membered) from the CIF geometry bond table, including rings that close through a symmetry operation
- Cremer-Pople ring puckering analysis with estimated e.s.d.s
- Interatomic distance calculation with estimated e.s.d.
- Interatomic distance range search
- Management of added interatomic distances
- Optional inclusion of calculated geometry parameters in the generated report
- Disorder Helper for summarising crystallographic disorder information
- Editable moiety and comment fields for disorder groups
- Optional inclusion of the disorder table in the generated report
- ORTEP-style SVG structure plotting from CIF atom, bond, symmetry, and ADP data
- Interactive ORTEP view rotation and manual atom/bond display overrides
- Manual hydrogen-bond annotations in the ORTEP plot based on visible atoms and simple geometric criteria
- Optional use of the current ORTEP plot as an inline figure in the HTML preview and standalone HTML export
- ORTEP export as SVG or PNG
- ORTEP copy as PNG
- XYZ coordinate export of the currently visible ORTEP plot atoms, centered on their centroid
- XYZ copy to clipboard
- Powder pattern simulation from the CIF structure model for Cu Kα or Mo Kα (Kα1, Kα1 + Kα2, or weighted Kα), with reflection list and XY/CSV/SVG/PNG export
- Export as standalone HTML, Markdown, plain text, CSV, and RTF
- Copy as formatted preview, Markdown, or plain text

The following features are intentionally not part of this version:

- CIF editing
- CIF rewriting/saving
- Compare tab
- LaTeX export
- PDF export
- DOCX export

LaTeX or PDF output can later be generated from Markdown or the standalone HTML report using external tools or the browser print dialog.

## Current status

The current version contains a working browser-only implementation with:

- Responsive web UI
- Light/dark mode support via system preference
- File loading by button or drag and drop
- Multi-structure CIF picker for files with several `data_` blocks (`data_global` is ignored automatically; the picker only appears when more than one structure block is found)
- CIF parser for basic data items and loops
- Atom site extraction
- Unit-cell extraction
- Symmetry operation extraction
- Bond length extraction
- Bond angle extraction
- Symmetry footnotes for generated atoms
- Selection tab with filtered bond lengths, bond angles, and added distances
- Preview panel for the generated report
- Optional ORTEP figure display in the report preview
- Standalone HTML report export with embedded CSS and inline ORTEP SVG figure where present
- Floating/sticky sidebar and tab navigation
- Report options:
  - show/hide bond lengths
  - show/hide bond angles
  - show/hide calculated geometry parameters
  - show/hide ring-puckering parameters
  - show/hide disorder table
  - show/hide hydrogen-bond table
  - show/hide figure caption
  - middle-atom-only angle filtering
  - SI-style unit labels
  - separate or merged display of added distances
- Averages tab with grouped statistics
- Geometry Parameters tab:
  - element and atom selection
  - ligand atoms taken from the CIF geometry bond table
  - manual ligand inclusion/exclusion
  - CShM comparison for coordination numbers 2–6
  - τ₄, τ₄′, τ₅, and coordination polyhedron volume
  - stored calculated geometry-parameter results
  - optional inclusion of geometry-parameter results in the generated report
- Rings tab:
  - element and atom selection (heaviest element first, matching the other tabs)
  - automatic detection of 5- and 6-membered rings through the selected atom, from the CIF geometry bond table
  - detection of rings that close through a symmetry operation (for example a chelate ring around a metal on a special position)
  - per-ring "Reverse order" toggle for the ring traversal direction
  - Cremer-Pople ring puckering analysis: Q, θ, φ₂, q₂, q₃, and a Chair/Boat/Twist-Boat/Envelope/Half-Chair (6-ring) or Envelope/Twist (5-ring) conformation classification
  - Evans-Boeyens conformational decomposition (percentage character relative to the nearest primitive symmetric forms)
  - estimated e.s.d.s for all puckering parameters
  - stored calculated ring results
  - optional inclusion of ring results in the generated report
- Interatomic Distances tab:
  - single distance calculation
  - symmetry operation and translation code selection
  - estimated e.s.d. calculation
  - distance range search
  - management of added distances
- Disorder Helper tab:
  - extraction of disorder groups from atom-site disorder fields
  - extraction of restraints and constraints from embedded SHELXL RES data where available
  - compact or verbose atom-list display
  - optional exclusion of hydrogen atoms
  - editable moiety field with suggestion list
  - editable comment field with automatic comment suggestions
  - optional inclusion of the disorder table in the generated report
- ORTEP Plot tab:
  - lazy generation when the ORTEP Plot tab is opened
  - bonded-fragment/component selection
  - ORTEP-style SVG displacement ellipsoid plot
  - use of anisotropic displacement parameters where available
  - fallback atom drawing where ADPs are unavailable
  - symmetry-generated atoms from CIF geometry-bond symmetry data
  - completion of missing connectivity: bonds to symmetry-generated partners implied by the `_geom_angle` loop (for CIFs whose `_geom_bond` loop has no symmetry codes), and close `_geom_contact` distances such as η⁶ arene contacts
  - interactive mouse rotation
  - double-click view reset
  - probability-level selection
  - fixed or automatic drawing scale
  - separate bond-width and ORTEP-line-width controls
  - label-size controls
  - bond display options including two-colored bonds, bond shadows, and a bond halo toggle
  - optional hydrogen display
  - optional addition of coordinate hydrogen atoms missing from CIF geometry bonds
  - manual atom and bond visibility overrides
  - manual hydrogen-bond annotations between visible atoms
  - optional use of the current ORTEP plot as a figure in the HTML preview
  - removal of the ORTEP figure from the HTML preview
  - PNG copy to clipboard
  - PNG download
  - SVG download
  - XYZ copy to clipboard
  - XYZ download
- Powder Pattern tab:
  - Cu Kα or Mo Kα radiation
  - Kα1 only, Kα1 + Kα2 doublet (2:1), or weighted Kα as a single line
  - adjustable 2θ range, peak width (FWHM) and pseudo-Voigt Lorentz fraction
  - anomalous dispersion from the CIF `_atom_type_scat_dispersion_*` loop or International Tables
  - interactive plot with drag-to-zoom and hover read-out of h k l, 2θ, d, multiplicity and |F|
  - reflection list with multiplicities and relative intensities
  - XY, CSV, SVG and PNG download
- Export/download:
  - standalone HTML
  - RTF
  - Markdown
  - plain text
  - CSV
- Clipboard copy:
  - formatted preview without inline ORTEP SVG
  - Markdown
  - plain text
  - ORTEP PNG image

## CIF parser support

The parser currently supports the CIF features needed for the reporting and ORTEP workflows:

- `data_` blocks
- detection of multiple structure blocks within one file (files with more than one block containing both a unit cell and an atom-site loop trigger the structure picker; a `data_global` block is never treated as a selectable structure)
- simple data items
- quoted values
- semicolon-delimited multiline values
- inline comments outside quoted strings
- `loop_` blocks
- common atom-site loops
- common atom-site anisotropic displacement parameter loops
- common geometry bond loops
- common geometry angle loops
- common geometry hydrogen-bond loops where present
- common symmetry operation loops
- embedded multiline values such as `_shelx_res_file`
- CIF quoting rule for values containing apostrophes (for example `'O'Neil, J.'`): a quote only closes a value when it is followed by whitespace
- case-insensitive `data_` and `loop_` keywords

The parser is intentionally lightweight and is not a complete formal CIF validator.

### CIFs without geometry loops (database exports)

Database exports such as CSD/ConQuest files (`data_CSD_CIF_...`) contain only cell, symmetry and atom coordinates, without `_geom_bond` and `_geom_angle` loops and usually without displacement parameters. When a CIF has no `_geom_bond` loop, bonds are calculated on loading from the coordinates: two atoms are bonded when their distance is at most the sum of their covalent radii (Cordero et al., 2008) plus 0.4 Å. All symmetry operations and neighboring cells are searched, so bonds to symmetry-generated atoms receive normal symmetry codes. H–H bonds and bonds between two atoms of the same halogen (e.g. disordered PF6 fluorine positions) are skipped. If the angle loop is missing as well, all angles at atoms with two or more neighbors are generated too. The calculated values carry no standard uncertainties, and a message in the Messages panel states that the geometry was calculated. Fragments, reports, averages, geometry parameters, rings and the ORTEP plot then work as for a complete CIF; without ADPs, atoms are drawn as isotropic spheres (or with the fallback radius).

## Supported CIF data

The application uses, where available, data such as:

- `_chemical_formula_sum`
- `_chemical_formula_moiety`
- `_chemical_formula_weight`
- `_diffrn_ambient_temperature`
- `_cell_length_a`
- `_cell_length_b`
- `_cell_length_c`
- `_cell_angle_alpha`
- `_cell_angle_beta`
- `_cell_angle_gamma`
- `_cell_volume`
- `_space_group_name_H-M_alt`
- `_space_group_IT_number`
- `_atom_site_label`
- `_atom_site_type_symbol`
- `_atom_site_fract_x`
- `_atom_site_fract_y`
- `_atom_site_fract_z`
- `_atom_site_U_iso_or_equiv`
- `_atom_site_adp_type`
- `_atom_site_occupancy`
- `_atom_site_disorder_assembly`
- `_atom_site_disorder_group`
- `_atom_site_aniso_label`
- `_atom_site_aniso_U_11`
- `_atom_site_aniso_U_22`
- `_atom_site_aniso_U_33`
- `_atom_site_aniso_U_12`
- `_atom_site_aniso_U_13`
- `_atom_site_aniso_U_23`
- `_geom_bond_atom_site_label_1`
- `_geom_bond_atom_site_label_2`
- `_geom_bond_distance`
- `_geom_bond_site_symmetry_1`
- `_geom_bond_site_symmetry_2`
- `_geom_angle_atom_site_label_1`
- `_geom_angle_atom_site_label_2`
- `_geom_angle_atom_site_label_3`
- `_geom_angle`
- `_geom_angle_site_symmetry_1`
- `_geom_angle_site_symmetry_2`
- `_geom_angle_site_symmetry_3`
- `_geom_hbond_atom_site_label_D`
- `_geom_hbond_atom_site_label_H`
- `_geom_hbond_atom_site_label_A`
- `_geom_hbond_distance_DH`
- `_geom_hbond_distance_HA`
- `_geom_hbond_distance_DA`
- `_geom_hbond_angle_DHA`
- `_geom_hbond_site_symmetry_A`
- `_space_group_symop_operation_xyz`
- `_symmetry_equiv_pos_as_xyz`
- `_shelx_res_file`

Some common alternative tag names are also supported.

## Geometry parameters and CShM

The Geometry Parameters tab calculates coordination geometry descriptors for a selected atom.

Ligand atoms are taken from the CIF geometry bond table rather than from automatic radius-based neighbour searching. This keeps the calculation consistent with the bond information provided by the CIF.

The user can manually include or exclude ligand atoms before calculating the geometry parameters. This is useful for structures with disorder, alternative positions, or contacts that should not be part of the coordination sphere.

The tab can calculate:

- Continuous Shape Measures (CShM) for coordination numbers 2–6
- τ₄ for four-coordinate centers
- τ₄′ for four-coordinate centers
- τ₅ for five-coordinate centers
- coordination polyhedron volume `V`

The octahedricity parameter `O` is intentionally not included.

Calculated geometry-parameter results are stored in the tab until they are removed or the CIF is reloaded.

Geometry-parameter results can be included in or excluded from the generated report using the global report option. Included geometry-parameter results are added as a separate `Geometry parameters` table in the report preview and in standalone HTML, Markdown, plain text, and RTF exports.

Limitations:

- The calculation depends on the CIF geometry bond table.
- If relevant bonds are missing from the CIF, the coordination sphere may be incomplete.
- Symmetry-generated ligand atoms are handled where symmetry information is provided in the CIF bond table.
- Disorder and alternative positions may require manual ligand selection.
- CShM values are only available for coordination numbers 2–6.
- Geometry parameters are not currently included in the CSV export.

## Ring puckering (Cremer-Pople)

The Rings tab detects 5- and 6-membered rings through a selected atom and calculates Cremer-Pople ring puckering parameters.

Ring detection:

- Rings are searched from the CIF geometry bond table (hydrogen atoms excluded), starting at the selected atom.
- Rings that close through a symmetry operation (for example a chelate ring around a metal sitting on a special position) are found too. Rather than symbolically composing symmetry operators along the ring path, every heavy atom is expanded by every site-symmetry code appearing in the CIF bond table, and connectivity between these expanded copies is reconstructed by matching real Cartesian distances against the CIF-reported bond distances for that atom-label pair — the same distance-based bond perception real crystallographic software uses.
- The selected atom is always the ring's starting point. Between the two possible traversal directions, the default (non-reversed) one is chosen the same way PLATON's own ring search canonicalises duplicate ring windings: by atom-list index rather than by any 3D handedness (which is not well-defined without a fixed viewing direction). A per-ring "Reverse order" checkbox flips this for the calculation; Q, θ, and the conformation family are direction-independent, but φ₂ is not.
- Symmetry-generated ring atoms are labeled using the same convention as the rest of the report (`'`, `''`, `'''` for the first three symmetry codes encountered, roman numerals afterwards).

Calculated parameters (D. Cremer & J. A. Pople, *J. Am. Chem. Soc.* 1975, 97, 1354–1358):

- `Q` — total puckering amplitude
- `θ`, `φ₂` — polar and azimuthal puckering angle (6-membered rings)
- `q₂`, `q₃` — puckering amplitude components
- conformation classification: Chair/Boat/Twist-Boat/Envelope/Half-Chair for 6-membered rings, Envelope/Twist for 5-membered rings, or Planar
- Evans-Boeyens conformational decomposition (G. G. Evans & J. A. Boeyens, *Acta Cryst.* 1989, B45, 581–590): expresses the ring's actual pucker as a normalised percentage combination of the nearest primitive symmetric forms (e.g. "90.0% Chair + 2.6% Boat (φ=240°) + 7.4% Twist-Boat (φ=270°)"), rather than snapping to a single nearest family. Not calculated for planar rings.

Estimated standard deviations (e.s.d.s) are propagated from the atomic-coordinate e.s.d.s in the CIF, following the approach used by PLATON's ring-puckering routine (R. Norrestam, *Acta Cryst.* 1981, A37, 764–765): each ring atom's isotropic Cartesian position variance (rotated through the relevant symmetry operation where applicable) propagates linearly through the Cremer-Pople formulas for Q, θ, φ₂, q₂, and q₃. Values are displayed in `value(esd)` notation.

Calculated ring results are stored in the tab until they are removed or the CIF is reloaded.

Ring results can be included in or excluded from the generated report using the global report option. Included ring results are added as two separate tables in the report preview and in standalone HTML, Markdown, plain text, and RTF exports, placed directly after the geometry-parameters table (or after the bond-angle table if geometry parameters are not shown): a `Ring puckering parameters` table (Table *n*.1: Q, θ, φ₂, q₂, q₃, conformation) and an `Evans-Boeyens conformational decomposition` table (Table *n*.2: ring atoms, N, decomposition text) — kept separate since the decomposition text is long and does not fit alongside the numeric columns.

Limitations:

- Only 5- and 6-membered rings are detected.
- Ring detection depends on the CIF geometry bond table; missing bonds may prevent a ring from being found.
- Symmetry-generated ring closures are found via distance matching against CIF-reported bond distances (±0.05 Å tolerance), not via full space-group expansion.
- E.s.d. propagation uses an isotropic approximation of each atom's Cartesian position variance (no off-diagonal covariance terms), matching the approximation PLATON itself documents for this calculation.
- Ring results are not currently included in the CSV export.

## Ring centroids and π interactions (Cg / π)

The **Cg / π** tab is calculated from the coordinates when a CIF is loaded (`static/js/cg-calc.js`, adapted from the author's XtalContacts), independent of the CIF bond table, so it also works for coordinate-only CIFs:

- connectivity from covalent radii (with extra tolerance for (earth)alkali–non-metal and some metal–ligand pairs), residues, completion of molecules on special positions, ring search
- **Ring centroids (Cg):** ring atoms, size, planarity (mean absolute ring torsion < 10°), fractional coordinates of Cg; 3- and 4-membered rings are hidden unless enabled
- **Metal–Cg (η coordination):** a metal is η^n-bonded when n ≥ 3 atoms of one planar ring are within bonding distance; M–Cg with s.u., perpendicular distance of M from the ring plane, slippage, tilt of M–Cg against the ring normal, and Cg–M–Cg angles
- **π···π:** Cg···Cg (< 6.0 Å, β < 60°) with α, β, γ, perpendicular distances and slippage; filter "stacking only" (Cg···Cg ≤ 4.0 Å, α ≤ 20°, default) and each pair once
- **X–H···π** (H···Cg < 3.0 Å, γ < 40°) and **Y–X···π** (X···Cg < 4.0 Å, γ < 30°, X a terminal atom)
- standard uncertainties from the coordinate and cell s.u.; symmetry codes from the same app-wide list as all other tables (′, ″, ‴, IV …), with "Cg*n* is the centroid of …" notes below each table
- **Report:** with "Cg / π interactions" ticked under *Include in report*, the metal–Cg, Cg–M–Cg, π···π, X–H···π and Y–X···π tables (as filtered in the tab) follow the ring parameters in the preview and in all exports (HTML, RTF, Markdown, plain text, CSV)

## ORTEP SVG plot and XYZ export

The ORTEP Plot tab generates an ORTEP-style SVG structure plot from the loaded CIF, and can export the currently displayed atoms as plain XYZ coordinates.

The ORTEP model is generated lazily when the ORTEP Plot tab is opened. Loading a CIF file does not automatically create an ORTEP plot while the user is working in other tabs.

The ORTEP sidebar is grouped into collapsible sections: **Style** (style profile, with the active profile and a "modified" marker shown in the section header; save, delete, export/import of settings), **Structure** (fragment), **Atoms** (model, probability and ellipsoid options or ball options, fill and lighting, element colors and radii), **Bonds** (width, two-colored or one-color, metal–ligand bonds, η rings, shadows and halos with their sizes), **Lines & labels**, **Options** (hydrogen atoms, drawing scale, expansion) and **Export** (background, PNG size, copy/download, figure). Short choices are segmented buttons, sliders are single-line, controls without effect in the current mode are hidden, and the open/closed state of each section is remembered in the browser.

The ORTEP Plot tab supports:

- bonded-fragment/component selection
- use of CIF geometry bonds
- use of symmetry information from CIF geometry-bond symmetry fields
- use of anisotropic displacement parameters where available
- fallback atom drawing for atoms without anisotropic displacement parameters
- probability-level selection for displacement ellipsoids
- automatic or fixed drawing scale
- size-adaptive label size: the label size is given in Å (0.05–0.60 Å, default 0.16 Å) like the bond width, so labels keep the same size relative to the atoms for small and large structures (minimum 6 px); older pixel values are converted
- size-adaptive bond width and line width ("Line width" slider: ellipsoid lines, atom outlines, cartoon outlines): the bond width is a physical thickness in Å (0.01–0.30 Å), so bonds keep the same proportion to the ellipsoids for small and large structures; ellipsoid lines and outlines scale with the drawing (lines keep a minimum width of about half a pixel). Halo and shadow sizes are in Å as well (sliders under the Shadows/Halos switches, shown while they are on): "Halo" is the white margin on each side of a bond (0.005–0.15 Å, default 0.031 Å), "Shadow" the offset of the bond shadow to the right and down (0.002–0.06 Å, default 0.008 Å; the shadow widens with it); both are saved and stored in profiles. Older saved pixel values are converted automatically
- label display and label-size controls
- optional carbon and hydrogen labels
- optional hydrogen atom display (all, heteroatom-only, or hidden)
- optional addition of coordinate hydrogen atoms missing from CIF geometry bonds
- two-colored bond drawing (every element, including C and H, uses its element color)
- element color schemes: ciflordg (default), XtalContacts, Jmol (CPK), sd-standard (taken from a Diamond 3 document; ball & stick with principal circles on all atoms except C and H, solid fill, black lines, bonds and labels: metals red, alkali metals (K, Na) orange #ff6600, N blue, O green, S yellow, halogens light green, C black, H white; radii metals 0.375, S 0.27, halogens 0.24, H 0.135, others 0.20 Å), sd-ortep (Diamond's ADP-ellipsoid pictures: sd-standard colors, but C white with a black outline; principal ellipses on all atoms except C and H), fm-presentation (taken from Diamond 3 documents: pure colors, metals red #ff0000, alkali metals orange #ff6600, all halogens light green #ccffcc, N green, O blue, C grey, B olive #808040, H light yellow #ffff99; with its own ball radii: metals 0.39 Å (Fe, Co 0.375 Å), alkali metals 0.44 Å, halogens 0.24 Å, H 0.135 Å, others 0.20 Å), Grayscale (publication), with per-element color overrides
- atom fill modes: light (classic ORTEP), solid color, 3D shaded (radial gradient on atoms, cylinder shading on bonds), cartoon (cel-shaded: flat color, one hard shadow band, highlight spot and ink outline whose thickness follows "Line width"), cartoon light (the same cartoon shape in the light-mode colors: pale fill, outlines in the element color)
- atom model: ellipsoids (ORTEP) or ball & stick; ball radii come from the color scheme if it defines them (fm-presentation), otherwise they default to 0.15 Å + 0.3 × covalent radius (Cordero et al. 2008, max. 0.55 Å, H 0.2 Å), can be changed per element in the element editor and scaled globally with "Ball size"; all fill modes (light, solid, 3D shaded, cartoon, cartoon light) work with balls
- lighting for 3D shaded and the cartoon modes: the light is placed freely on a small light ball (click or drag; arrow keys move it, double-click or Home resets). The center is light from the front, the rim grazing light from the side; default upper left. It sets atom highlights, bond cylinders (highlight position depends on how much the light falls across each bond) and cartoon shadows. "Shading" sets how dark the side away from the light gets (0–150 %), "Reflectance" the strength of the white highlight on the atoms from matte (0 %) to glossy (150 %), "Reflectance" in the Bonds section the same for the bond cylinders separately. "Highlight size" makes the highlight small and sharp (glossy, e.g. 25 %) or large and soft (satin, 100 %); in the cartoon modes it sets the size of the highlight spot. "Diffuse" (3D shaded only) selects the falloff: *Even* darkens steadily from the light point (no flat center, so no disk or ring on bright colors such as yellow or green), *Lambert* is the classic cosine falloff with an evenly lit center that is lifted above the base color and darkens toward the rim, as in Diamond: the light multiplies the color, so saturated colors stay pure (red stays #ff0000 up to the rim) and black stays black; the white highlight is weaker on dark surfaces (black bonds look nearly matte). The fm-presentation profile uses Lambert, a small highlight, a frontal light (highlight in the center of each ball, as in Diamond), no outlines (Line width 0 = none), ball size 0.95 (Diamond draws balls at about 94 % of the stored radius) and no halos or shadows, and shows H only on heteroatoms (N–H, O–H, B–H). Shading uses smooth gradients without visible steps. All are saved and stored in profiles; older saved light angles are converted
- line and label color: "Element color" (default) or "Black" (light grey on a dark plot), set separately for lines/outlines and for labels
- profile sd-ortep: ORTEP as Diamond draws ADP ellipsoids (taken from Diamond 3 documents): 30 % probability, ellipsoids with principal ellipses on all atoms except C and H, solid fill, metals red, alkali metals (K, Na) orange, N blue, O green, S yellow, halogens light green, C white with a black outline, H as small white spheres, black lines, black single-color bonds (0.07 Å), black labels (0.35 Å), H shown only on heteroatoms, no bond shadows
- automatic label placement: each label goes to the free side of its atom (the middle of the largest gap between its bonds, metal–Cg lines and H-bond contacts), tried every 15° close to the atom's outline; labels avoid atoms, lines, other labels and the plot edge, and are never placed nearer to another atom than to their own; after a first pass (front atoms first) all labels are placed again knowing the others
- Undo / Redo / Reset above the plot (also Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z or Ctrl+Y in the ORTEP tab, not while typing in a field): every change of style, colors, overrides, hidden items, label positions, molecule, H-bonds or orientation is a step; changes within half a second (a slider pull, one rotation) form one step; up to 20 steps, starting again with every structure (not stored in project files). Reset goes back to the chosen standard: the applied profile (for Diamond documents the chosen Diamond picture with its probability) and its start orientation, without individual colors, opacity, reflectance, line styles, label settings and label positions; hidden atoms/bonds and added H-bonds stay. Reset itself can be undone
- selection bar below the plot (always shown with a structure): what is selected, "Add to selection" (a plain click adds or removes, like Alt-click), "Show hidden (n)" and actions for the selection — 1 atom: label on/off, show/hide its H atoms, hide; 2 atoms: Distance (dashed line with value), Contact (dashed line), Bond (solid, joins the molecules); 3 atoms: Angle (at the middle atom in click order, value with arc); several atoms: labels on/off, hide; 1 bond: Distance (CIF value at the bond), hide; own bond or contact: value on/off, as contact/as bond, hide in plot (the distance stays in the list and the report), delete; a value: remove. Color, opacity, reflectance, line style and bond colors appear for atoms and bonds
- contacts and own bonds are the app's added distances (Interatomic Distances tab): they get the value with e.s.d. from the distance calculation and appear in that list and in the report; the list has an ORTEP column (— / contact / bond, value). Distances added in the Distances tab or by the search are not drawn by default; distances added in the plot are. Own bonds join molecules (also in the molecule list); contacts are drawn only between atoms that are in the plot
- values in the plot: distances at the middle of the line, parallel to it (beside the atoms for short lines), angles with an arc at the vertex; CIF values with e.s.d. where available (angles: matching CIF angle, otherwise computed); drag to move, double-click to place automatically again; labels avoid values and contact lines; values and their positions are saved in project files and are part of undo; Reset puts values back to their automatic place
- Diamond documents: dashed lines of the chosen picture (e.g. Co···H, K···O) are taken over — as added distances drawn as contacts, or, if the line is a CIF bond, as that bond drawn dashed
- labels by hand: drag a label to move it (it keeps its offset from the atom in Å when the view is rotated and is saved in project files; automatic labels avoid it), double-click a label to place it automatically again; "Auto label positions" (Lines & labels) and the selection's Reset do the same for all labels or the selected atoms. A plain click on a label selects its atom
- "Principal circles on balls (not C, H)": in ball & stick mode, all atoms except C and H get three principal circles on their balls (as Diamond draws them); C gets them too with "Inner lines on C atoms"
- "Draw C and H as balls": in ellipsoid mode, C and H are drawn as plain balls (radius from the color scheme or the element editor), all other atoms keep their ellipsoids
- ellipsoid styles: principal ellipses, octant (classic ORTEP cut-away octant), principal axes, outline only (no inner lines); optional inner lines on C atoms
- style profiles: built-in profiles (ciflordg classic, Publication grayscale octant, Color 3D, Color octant, sd-standard, sd-ortep, fm-presentation, Ball & stick (3D), Cartoon, Cartoon light, Minimal outline) plus your own named profiles
- bond colors: a free color for one-color bonds (or automatic), and metal–ligand bonds either like other bonds, in their own color, or in their own color and dashed (a manual per-bond style override still wins)
- η rings (Bonds section): a metal bonded to 3 or more atoms of a planar ring (η³–η⁸, e.g. Cp, arenes, K···arene) is drawn with one bond to the ring centroid (Cg, small dot) instead of the single metal–carbon bonds ("To Cg", default), or with all single bonds ("All bonds"). The rings come from the Cg / π calculation; the metal–Cg bond follows the metal–ligand bond style
- persistent ORTEP settings with JSON export/import
- optional bond shadows
- bond halo toggle 
- manual atom visibility overrides
- manual atom label overrides
- manual bond visibility overrides
- selection of atoms and bonds in the plot: click selects (small mouse movements still count as a click; rotation starts after about 4 px), Alt-click (Option-click on a Mac) adds to or removes from the selection, click on empty space clears it; the selection is marked in orange on screen only (not in PNG/SVG export or the figure)
- per-atom and per-bond color, opacity, reflectance and line style from the selection bar below the plot: color, opacity (without its own value the global opacity applies), reflectance (3D shaded and cartoon fills only), line style of the selected bonds (auto / solid / dashed), bond colors of the selected bonds (auto / two-colored / one color; choosing a color makes a bond one-colored, choosing two-colored removes its own color), "Reset" returns all individual settings of the selected atoms and bonds (color, opacity, reflectance, line style, bond colors, label) to the style (visibility is not changed), "+ bonds" adds the bonds of the selected atoms. A colored bond is drawn in one color; two-colored bonds use the per-atom colors for their halves
- opacity per element in the element editor (Atoms section, next to color and radius; saved in profiles): applies to all atoms of that element; a bond fades with them when both of its atoms have an element opacity (C–C with C, C–N only if N has one too). Individual atoms and bonds (selection bar) keep their own opacity; an individual atom does not change its bonds (use "+ bonds" to include them). Labels follow their atom. Colors and opacities are stored in project files. Applying a profile, resetting the settings to defaults or importing settings removes all individual atom and bond styles (color, opacity, reflectance, line style, bond colors, label); hidden atoms and bonds stay hidden
- manual hydrogen-bond annotations between visible atoms
- interactive mouse rotation
- double-click view reset
- use of the current ORTEP plot as an inline SVG figure in the HTML preview
- removal of the ORTEP figure from the HTML preview
- PNG copy to clipboard and PNG download at a selectable resolution of 1×, 2×, 3× (default) or 4× (1100 × 800 to 4400 × 3200 px); the choice is saved in the browser and kept when a style profile is applied
- SVG download
- XYZ copy to clipboard
- XYZ download

All style settings (probability, atoms, bonds, lines & labels, options) are saved automatically in the browser (localStorage) and restored on the next visit. The current state can be saved as a named style profile; profiles are stored in the browser as well and can be applied, overwritten, or deleted from the "Style profiles & settings" section. That section also exports the current settings together with all your profiles as a small JSON file, imports such a file again, or resets everything to the defaults. Fragment choice, expansion limits, and manual overrides are structure-specific and are not stored. The element color schemes (except the ciflordg default) are taken from XtalContacts; outline, fill, and label colors are derived from the element color, and very light colors are darkened automatically for lines and labels so they stay visible on white.

Hydrogen-bond annotations are added interactively. When a hydrogen atom is selected, the app searches for plausible acceptor atoms among the atoms currently visible in the ORTEP plot using simple geometric criteria. Added hydrogen bonds are drawn as dashed H···A contacts and can be removed again. The feature is intended for selected plot annotations, not for full hydrogen-bond network analysis.

The plot background (Export > Background) is Auto, White, or Dark. Auto follows the app theme (system dark mode). A dark plot is drawn natively, not color-inverted: outlines, labels and default bond colors are lightened, light-mode fills become dark tints of the element color, and bond halos use the background color. The exported SVG and PNG look exactly like the view on screen.

The ORTEP figure can be inserted into the HTML preview by using the ORTEP Plot controls. The inserted figure is a frozen copy of the current ORTEP SVG view. Subsequent rotation or styling changes do not update the preview figure until the user explicitly updates it again.

The ORTEP figure is included in the standalone HTML export as inline SVG when it has been added to the preview. It is not embedded in RTF, Markdown, plain-text, or CSV exports.

XYZ export writes exactly the atoms currently visible in the ORTEP plot: atoms hidden through the hydrogen display options, manual atom overrides, or omitted disorder alternatives are excluded, and any coordinate hydrogen atoms added via the ORTEP options are included. Coordinates are re-centered on the unweighted geometric centroid of the exported atoms, so the exported molecule is placed near the origin regardless of its position in the unit cell. Atoms are sorted by descending atomic number (hydrogen last), with a stable sort so atoms of the same element keep their CIF label order. No atom labels are written, matching plain XMol .xyz format. The exported filename encodes the component's chemical formula, which is not recalculated from the current visibility state and does not change when individual atoms are hidden.

Limitations:

- The plot depends on atom coordinates, unit-cell parameters, CIF geometry bonds, symmetry operations, and ADP data present in the CIF.
- If CIF geometry bonds are incomplete, the displayed bonded fragment may be incomplete.
- Extended or polymeric structures may be truncated by the expansion limits.
- The ADP-to-ellipsoid rendering is intended as a practical browser-based visualisation and should be validated against established crystallographic drawing programs for critical publication use.
- Hydrogen-bond annotations use simple geometry-based criteria and only consider atoms currently visible in the ORTEP plot.
- Hydrogen-bond annotations are intended for manual plot annotation, not full packing or hydrogen-bond network analysis.
- PNG export and PNG clipboard copy are generated in the browser from the SVG representation.
- PNG clipboard copy depends on browser support for image clipboard writing and may require a secure browser context.
- ORTEP plots are not written back to CIF files.
- XYZ export reflects only the atoms currently visible in the ORTEP plot and does not perform its own connectivity or disorder analysis.
- The formula shown in the XYZ/PNG/SVG filename reflects the identified component, not the atoms currently hidden or shown in the plot.

## Powder pattern simulation

The `Powder Pattern` tab calculates a powder diffractogram from the structure model in the CIF. No `_geom` loops are needed.

Calculation:

- Every atom site is expanded with the CIF symmetry operations into the full unit cell; duplicates on special positions are removed, so `_atom_site_occupancy` is used as the chemical occupancy.
- Structure factors use the IT92 four-Gaussian scattering factors (International Tables Vol. C, Table 6.1.1.4), the site occupancy, and the displacement parameters: anisotropic where an `_atom_site_aniso_*` row exists (U or B), otherwise `_atom_site_U_iso_or_equiv` or `_atom_site_B_iso_or_equiv`. Atoms without any displacement parameter get U = 0.05 Å² and a warning.
- Anomalous dispersion: f′ and f″ are taken from the CIF `_atom_type_scat_dispersion_real/imag` loop when `_diffrn_radiation_wavelength` matches the chosen radiation within 1 %; otherwise f″ comes from International Tables Vol. C, Table 4.2.6.8, and f′ = 0. It can be switched off.
- Friedel mates are averaged. Reflections with the same d-spacing and the same intensity are merged into one line; their count is the multiplicity. Systematic absences follow from F = 0, so no Laue group or space-group symbol is needed.
- Integrated line intensity: I = m·|F|²·LP with LP = (1 + cos²2θ)/(sin²θ·cosθ).
- Peaks are pseudo-Voigt with a constant FWHM and adjustable Lorentz fraction η.

Wavelengths:

| Radiation | Kα1 / Å | Kα2 / Å | weighted Kα / Å |
|---|---|---|---|
| Cu | 1.540598 | 1.544426 | 1.54184 |
| Mo | 0.709317 | 0.713607 | 0.71073 |

Kα modes:

- **Kα1 only**: instruments with a primary Ge monochromator (for example transmission geometry).
- **Kα1 + Kα2 (2:1)**: instruments without a primary monochromator (Ni filter, Bragg-Brentano); each reflection appears as a doublet whose splitting grows with 2θ.
- **Kα weighted**: one line at the weighted Kα wavelength, as in Mercury.

The reflection list and the relative intensities refer to the first emission line (Kα1 or weighted Kα). The plot can be zoomed by dragging across it; a double-click resets the view. XY export contains the full calculated profile, CSV export the reflection list at the chosen threshold.

Not modelled: preferred orientation, absorption, sample displacement, background, angle-dependent peak widths, and monochromator polarisation. Very large cells at high 2θ limits can take a few seconds; above a fixed limit the tab asks for a smaller 2θ max.

The scattering-factor and f″ tables are taken over from [xfileprep](https://github.com/radi0sus/xfileprep).

## Interatomic distances

The Interatomic Distances tab can calculate additional distances from atom coordinates, unit-cell parameters, symmetry operations, and translation codes.

The e.s.d. for calculated distances is estimated from coordinate and unit-cell e.s.d.s.

Limitations:

- Correlations are not considered.
- The calculation is intended as a practical estimate.
- The result depends on the availability and quality of coordinate and unit-cell e.s.d.s in the CIF.

Added distances are managed in the Interatomic Distances tab.

Added distances are included in:

- preview
- exports
- average calculations

To exclude an added distance, remove it from the added-distance table.

Added distances can either be shown in a separate section or merged into the bond-length table.

## Disorder Helper

The Disorder Helper tab summarises disorder information from the CIF.

It uses atom-site disorder fields where available:

- `_atom_site_disorder_assembly`
- `_atom_site_disorder_group`
- `_atom_site_occupancy`
- `_atom_site_label`
- `_atom_site_adp_type`

If an embedded SHELXL RES file is available through `_shelx_res_file`, the Disorder Helper also scans it for common restraints, constraints, and SAME instructions.

Currently recognised restraint/constraint instructions include:

- restraints:
  - `SAME`
  - `SADI`
  - `RIGU`
  - `SIMU`
  - `DELU`
  - `ISOR`
  - `DFIX`
- constraints:
  - `EADP`

The generated disorder table contains:

- Assembly
- Part
- Occupancy
- Atoms
- Moiety
- Restraints
- Constraints
- Comment

The `Moiety` field is editable and supports free text with suggestions from a built-in moiety library. The library includes common solvents, ions, and organic fragments using Unicode subscripts and superscript charges, for example `PF₆⁻`, `BF₄⁻`, `CH₂Cl₂`, and `H₂O`.

The `Comment` field is editable. Some comments are generated automatically where applicable, for example:

- disorder about a symmetry operation
- isotropic refinement
- partially isotropic refinement
- moiety-based comments from the suggestion library

Options:

- exclude hydrogen atoms
- compact or verbose atom-list display
- regenerate from CIF
- clear manual edits

The disorder table can be included in or excluded from the generated report using the global report option.

Limitations:

- Disorder detection depends on the disorder fields present in the CIF.
- The SHELXL RES parser is pragmatic and searches common commands rather than fully parsing SHELXL syntax.
- SAME association is assigned to the first following disordered atom line in the embedded RES file.
- Complex or unusual disorder models may require manual editing of the generated table.
- Manual edits are held in browser memory and are reset when a new CIF is loaded.

## Hydrogen bonds

A hydrogen-bond table is generated from the CIF hydrogen-bond loop where present, using:

- `_geom_hbond_atom_site_label_D`
- `_geom_hbond_atom_site_label_H`
- `_geom_hbond_atom_site_label_A`
- `_geom_hbond_distance_DH`
- `_geom_hbond_distance_HA`
- `_geom_hbond_distance_DA`
- `_geom_hbond_angle_DHA`
- `_geom_hbond_site_symmetry_A`

The table lists D–H···A distances and angles as provided in the CIF and is not recalculated from atomic coordinates.

Unlike the bond-length and bond-angle tables, the hydrogen-bond table is not affected by the element/atom selection filter, since hydrogen bonds are not tied to a single coordination center. This matches the behaviour of the disorder table.

The hydrogen-bond table can be included in or excluded from the generated report using the global report option.

Limitations:

- The table is only available if a hydrogen-bond loop is present in the CIF.
- Values are taken as provided in the CIF, not recalculated.
- No automatic hydrogen-bond search is performed for the report table (see ORTEP Plot for manual hydrogen-bond annotation in the structure plot).

## Average calculations

The Averages section groups values by element pattern.

Examples:

- bond lengths and distances:
  - `Fe–N`
  - `Fe···O`
- bond angles:
  - `N–Fe–N`
  - `O–Fe–N`

The standard deviation shown in the Averages section describes the scatter of the grouped selected values.

It is not the crystallographic e.s.d. of the mean.

Individual crystallographic e.s.d.s are currently not propagated into the average statistics.

## Project files

"Save → Project" writes one JSON file (`<name>.ciflord.json`) that reopens the session as it was. It is opened like a CIF: "Load → File", "Choose file" or by dropping it anywhere in the window; the app recognizes CIF, Diamond document and project file by their content.

The file contains:

- the CIF text **without reflection data** (`_shelx_hkl_file`, `_shelx_fcf_file` and their checksums, `_iucr_refine_fcf_details` are left out; `_shelx_res_file` stays because the Disorder Helper uses it), the file name and data block
- report options, filters and sorting, report/average ticks, added and searched interatomic distances and the symmetry codes they use
- calculated geometry parameters (centers and ligands) and ring results, Cg / π options, Disorder Helper options and edits
- the ORTEP plot: all style settings (as in a profile) and the applied profile name, molecule and expansion limits, orientation, per-atom and per-bond overrides, added H-bonds
- the powder pattern settings and zoom
- the active tab

Everything that follows from the CIF (bonds, angles, rings, Cg values, the powder pattern, …) is recalculated on opening. Opening a project also makes its ORTEP style the current style. Missing parts keep the app defaults, unknown keys are ignored; files from a newer, incompatible format version are refused with a message.

## Diamond documents

Diamond 3 documents (`*.diamdoc`, Crystal Impact) can be opened like a CIF (button, file dialog or drag and drop). They are only read, not written. The binary format is undocumented; the reader was built and checked against example documents and their CIFs.

Taken over from the document:

- the structure as a CIF would give it: cell with esds (V is calculated, with its esd), space group number and symmetry operators (incl. centering), formula, formula weight, Z, density, all atoms with coordinates, occupancies, U(eq) and anisotropic U with esds, disorder assemblies and groups, and the CIF's bonds and angles with their esds and symmetry codes. Distances and angles measured in Diamond itself and inserted dummy atoms (centroids) are left out. The space group symbol is given for the standard settings and P2₁/n; otherwise only the number is known.
- from the pictures only what the ORTEP plot can show: the drawing style, the orientation and the molecule shown. Pictures in a recognized style (sd-ortep = ADP ellipsoids, Diamond mode 4; fm-presentation; sd-standard) apply that profile; for ellipsoid pictures the probability stored in the document (30/50/70/90 %) is used. The default picture is the first sd-ortep picture, otherwise the first fm-presentation, otherwise the first sd-standard picture. With two or more recognized pictures, "Diamond picture" at the top of ORTEP → Style switches between them (name, style, probability and number of atoms are listed); switching applies the picture's profile, orientation, molecule and hidden atoms and drops your own changes, like a profile change. The choice is saved in project files. Pictures in other styles and packing pictures (polyhedra, wire-frame bonds) are left out; if no picture is recognized, the ciflordg classic profile is used and only orientation and molecule are taken over. Atoms of a disorder group that the Diamond picture leaves out (minor part) are hidden. Polyhedra, packing pictures, unit cell, labels and text, transparency and long chains or networks are not reproduced; the plot shows the molecule as the app always does.

Diamond documents contain no refinement or data collection details, no H-bond or contact tables and no embedded .res file. The crystal data table marks these rows as "not in Diamond file", and the sidebar shows a note. Saving a project from a Diamond document keeps this information.

## SHELX files

SHELX instruction and result files (`*.res`, `*.ins`) can be opened like a CIF (button, file dialog or drag and drop); they are recognized by their content (CELL, SFAC, TITL/LATT/UNIT). The file is converted into a CIF internally, so everything else works as for a CIF.

Taken over from the file:

- CELL and ZERR: wavelength, cell with esds (V is calculated, with its esd), Z; LATT and SYMM: all symmetry operators (inversion and centering expanded). The space group symbol and number are identified from the operators (all settings of the International Tables, generated from gemmi's table); for an unusual origin the symbol is marked as not identified.
- SFAC and UNIT: sum formula (Hill order), formula weight, density and F(000) (number of electrons). The formula weight can differ from a SHELXL CIF in the second decimal (slightly different atomic weights).
- TEMP (in K) and SIZE.
- all atoms: free-variable coding (10m+p with FVAR) of coordinates, occupancies and U is decoded, occupancies on special positions are divided by the site symmetry as in a SHELXL CIF, riding atoms get −1.2/−1.5 × U(eq) of the preceding atom, H atoms in riding AFIX groups are flagged "calc". PART gives the disorder group; disorder assemblies are formed as SHELXL does (all parts of one connected fragment, parts linked by a free variable or SUMP share a letter). Labels are written upper case with the element part as in a SHELXL CIF (FE1 → Fe1). Q peaks are ignored.
- the summary SHELXL writes after HKLF: R1 (I > 2σ(I) and all data), wR2 (all data), GooF, restrained GooF, reflections (total and observed), parameters, restraints, residual density.
- the file itself as embedded `_shelx_res_file`, so the Disorder Helper lists restraints and constraints.

A .res file has no esds for atoms and no bond or angle lists. Bonds and angles are calculated from covalent radii (d ≤ r1 + r2 + 0.4 Å) without esds, without bonds to H atoms (as in a SHELXL CIF) and without bonds between different disorder parts (SHELX PART rules; a negative part makes no bonds to its own symmetry images). Data collection details (θ range, measured reflections, R(int)), µ, wR2 for I > 2σ(I), the Flack parameter and H-bond tables are not in a .res file; the crystal data table marks these rows as "not in .res file", and the sidebar shows a note. An .ins file has no refinement results. Saving a project from a SHELX file keeps this information.

## Export formats

### Standalone HTML

Standalone HTML export writes a complete HTML report containing the current preview content and embedded CSS.

If an ORTEP figure has been added to the preview, it is included in the standalone HTML export as inline SVG.

The standalone HTML export is intended for browser viewing, printing, PDF creation through the browser print dialog, and archival sharing as a single file.

### RTF

RTF export is intended for word processors such as Microsoft Word or LibreOffice Writer.

It preserves basic formatting such as:

- bold captions
- italics
- superscripts
- subscripts
- tables
- symmetry notes
- geometry-parameter tables
- ring-puckering-parameter tables
- disorder tables

ORTEP plots are not included in RTF export.

### Markdown

Markdown export is intended for readable text-based reports and further conversion using tools such as Pandoc.

Included geometry-parameter results are exported as a Markdown table.

Included ring-puckering results are exported as a Markdown table, using Unicode Greek letters and subscripts (`θ`, `φ₂`, `q₂`, `q₃`) rather than ASCII spelled-out labels.

Included disorder rows are exported as a Markdown table.

Included hydrogen-bond rows are exported as a Markdown table.

ORTEP plots are not included in Markdown export.

### Plain text

Plain text export provides a simple fixed-width readable report.

Included geometry-parameter results are exported as an aligned plain-text table.

Included ring-puckering results are exported as an aligned plain-text table, using Unicode Greek letters and subscripts (`θ`, `φ₂`, `q₂`, `q₃`) rather than ASCII spelled-out labels.

Included disorder rows are exported as an aligned plain-text table.

Included hydrogen-bond rows are exported as an aligned plain-text table.

ORTEP plots are not included in plain-text export.

### CSV

CSV export is intended for reuse in spreadsheet or data-processing software.

The CSV contains selected/exported numerical geometry data from bond lengths, angles, and added interatomic distances, as well as exported disorder-table rows.

The current CSV format uses:

- `type`
- `atoms`
- `cif-value`
- `source`
- `value`
- `assembly`
- `part`
- `occupancy`
- `moiety`
- `restraints`
- `constraints`
- `comment`

For bond lengths, angles, and added interatomic distances:

- `cif-value` is the original value including crystallographic e.s.d. notation, for example `1.844(10)`
- `value` is the numerical value only, for example `1.844`

For disorder rows:

- `type` is `disorder`
- `source` is `disorder-helper`
- disorder-specific columns are filled where available

Typographic dashes are converted to ASCII hyphens in the CSV output.

Geometry-parameter results, ring-puckering results, hydrogen-bond table rows, and ORTEP plots are not currently included in the CSV export.

## Notes on copy/paste

Formatted copy uses the browser selection and clipboard mechanism.

This works well in many browsers, but exact formatting can depend on the target application.

Microsoft Word and other word processors may not reproduce the browser preview exactly when using formatted copy, because browser CSS is only partially transferred through the clipboard.

Inline SVG from the ORTEP figure is intentionally omitted from formatted preview copy to avoid SVG text labels being pasted as plain text in word processors. Use ORTEP PNG copy or PNG/SVG download for transferring the plot image.

True RTF clipboard copy is not reliable in browsers, especially when running from `file://`.

Therefore:

- formatted preview copy is supported, but omits the inline ORTEP SVG figure
- Markdown copy is supported
- plain text copy is supported
- ORTEP PNG image copy is supported where the browser allows image clipboard writing
- ORTEP XYZ text copy is supported where the browser allows clipboard text writing
- standalone HTML download is supported and includes the inline ORTEP SVG figure if present
- RTF download is supported
- direct RTF clipboard copy is not provided

For word-processor workflows, use the RTF download where possible. ORTEP plots can be exported or copied separately as PNG, or exported separately as SVG. For a single-file report including the ORTEP SVG figure, use the standalone HTML export.

## Known limitations

- The CIF parser is pragmatic, not a full CIF validator.
- Only one structure block can be loaded at a time; combining data from several blocks of the same file is not supported.
- Disorder handling is pragmatic and may require manual review.
- Occupancy handling is limited.
- Hydrogen treatment depends on the data present in the CIF.
- The hydrogen-bond table is independent of the element/atom selection filter, matching the disorder table behaviour.
- Geometry-parameter calculations depend on the CIF geometry bond table.
- CShM calculations are available for coordination numbers 2–6.
- Geometry-parameter results are not currently included in CSV export.
- Ring detection is limited to 5- and 6-membered rings, and depends on the CIF geometry bond table.
- Ring e.s.d. propagation uses an isotropic Cartesian variance approximation (no off-diagonal covariance terms).
- Ring results are not currently included in CSV export.
- ORTEP plotting depends on CIF geometry bonds and available ADP data.
- ORTEP hydrogen-bond annotations only consider currently visible atoms and are not a packing-network search.
- ORTEP plots can be included as inline SVG in the preview and standalone HTML export, but are not embedded in RTF/Markdown/plain-text/CSV exports.
- ORTEP PNG clipboard copy depends on browser support and security context.
- XYZ export mirrors the currently visible ORTEP atoms (WYSIWYG) rather than performing independent molecule or disorder detection.
- Manual Disorder Helper edits are not written back to CIF files.
- The powder pattern uses constant peak widths and no preferred-orientation, absorption or background model; f′ is zero unless the CIF provides it for the chosen wavelength.
- No CIF editing or rewriting is provided.
- No LaTeX, PDF, DOCX export is provided directly.

## Citations

### Continuous Shape Measures (CShM) and τ geometry indices

The `Geometry Parameters` tab's CShM comparison is based on:

> Mark Pinsky, David Avnir,  
> "Continuous Symmetry Measures. 5. The Classical Polyhedra",  
> *Inorganic Chemistry* **1998**, *37*, 5575-5582.  
> https://doi.org/10.1021/ic9804925

> Santiago Alvarez, Pere Alemany, David Casanova, Jordi Cirera, Miquel Llunell, David Avnir,  
> "Shape maps and polyhedral interconversion paths in transition metal chemistry",  
> *Coordination Chemistry Reviews* **2005**, *249*, 1693-1708.  
> https://doi.org/10.1016/j.ccr.2005.03.031

The ideal reference polyhedra (coordinates) follow the same set used by `cosymlib` and related CShM tools:

> https://github.com/GrupEstructuraElectronicaSimetria/cosymlib/blob/master/cosymlib/shape/ideal_structures_center.yaml

The τ₄, τ₄′ (CN 4) and τ₅ (CN 5) geometry indices are based on:

> Lei Yang, Douglas R. Powell, Robert P. Houser,  
> "Structural variation in copper(i) complexes with pyridylmethylamide ligands: structural analysis with a new four-coordinate geometry index, τ₄",  
> *Dalton Transactions* **2007**, 955-964.  
> https://doi.org/10.1039/B617136B

> Andrzej Okuniewski, Damian Rosiak, Jarosław Chojnacki, Barbara Becker,  
> "Coordination polymers and molecular structures among complexes of mercury(II) halides with selected 1-benzoylthioureas",  
> *Polyhedron* **2015**, *90*, 47-57.  
> https://doi.org/10.1016/j.poly.2015.01.035

> Anthony W. Addison, T. Nageswara Rao, Jan Reedijk, Jacobus van Rijn, Gerrit C. Verschoor,  
> "Synthesis, structure, and spectroscopic properties of copper(II) compounds containing nitrogen-sulphur donor ligands; the crystal and molecular structure of aqua[1,7-bis(N-methylbenzimidazol-2′-yl)-2,6-dithiaheptane]copper(II) perchlorate",  
> *Journal of the Chemical Society, Dalton Transactions* **1984**, 1349-1356.  
> https://doi.org/10.1039/DT9840001349

### Octahedral distortion parameters (OctaDist)

The octahedral distortion parameters (d_mean, ζ, Δ, Σ, Θ, Θmin, Θmax) shown for CN 6 in the `Geometry Parameters` tab are a JavaScript port of the algorithms in OctaDist (`octadist/src/calc.py`, https://github.com/OctaDist/OctaDist) and reproduce its results:

> Rangsiman Ketkaew, Yuthana Tantirungrotechai, Phimphaka Harding, Guillaume Chastanet, Philippe Guionneau, Mathieu Marchivie, David J. Harding,  
> "OctaDist: a tool for calculating distortion parameters in spin crossover and coordination complexes",  
> *Dalton Transactions* **2021**, *50*, 1086-1096.  
> https://doi.org/10.1039/D0DT03988H

The individual parameters are defined in:

ζ (sum of the deviations of the six M–L distances from their mean):

> M. Buron-Le Cointe, J. Hébert, C. Baldé, N. Moisan, L. Toupet, P. Guionneau, J.-F. Létard, E. Freysz, H. Cailleau, E. Collet,  
> "Intermolecular control of thermoswitching and photoswitching phenomena in two spin-crossover polymorphs",  
> *Physical Review B* **2012**, *85*, 064114.  
> https://doi.org/10.1103/PhysRevB.85.064114

Δ (mean squared relative bond-length deviation):

> Michael W. Lufaso, Patrick M. Woodward,  
> "Jahn–Teller distortions, cation ordering and octahedral tilting in perovskites",  
> *Acta Cryst.* **2004**, *B60*, 10-20.  
> https://doi.org/10.1107/S0108768103026661

Σ (sum of the deviations of the 12 cis L–M–L angles from 90°):

> James K. McCusker, Arnold L. Rheingold, David N. Hendrickson,  
> "Variable-Temperature Studies of Laser-Initiated ⁵T₂ → ¹A₁ Intersystem Crossing in Spin-Crossover Complexes: Empirical Correlations between Activation Parameters and Ligand Structure in a Series of Polypyridyl Ferrous Complexes",  
> *Inorganic Chemistry* **1996**, *35*, 2100.  
> https://doi.org/10.1021/ic9507880

Θ (sum of the deviations of the 24 trigonal twist angles from 60°):

> M. Marchivie, P. Guionneau, J.-F. Létard, D. Chasseau,  
> "Photo-induced spin-transition: the role of the iron(II) environment distortion",  
> *Acta Cryst.* **2005**, *B61*, 25.  
> https://doi.org/10.1107/S0108768104029751

### Ring puckering analysis (Cremer-Pople) and Evans-Boeyens conformational decomposition

The Cremer-Pople ring puckering parameters (Q, θ, φ₂, q₂, q₃) computed in the `Rings` tab are based on:

> Dieter Cremer, John A. Pople,  
> "A General Definition of Ring Puckering Coordinates",  
> *J. Am. Chem. Soc.* **1975**, *97*, 1354-1358.  
> https://doi.org/10.1021/ja00839a011

The Evans-Boeyens conformational decomposition (percentage character relative to the nearest primitive symmetric forms) is based on:

> Deborah G. Evans, Jan C. A. Boeyens,  
> "Conformational Analysis of Ring Pucker",  
> *Acta Cryst.* **1989**, *B45*, 581-590.  
> https://doi.org/10.1107/S0108768189008190

### PLATON

Several parts of the `Rings` tab were cross-checked against, or follow conventions established by, the program PLATON:

> Anthony L. Spek,  
> "Single-crystal structure validation with the program PLATON",  
> *J. Appl. Cryst.* **2003**, *36*, 7-11.  
> https://doi.org/10.1107/S0021889802022112

Specifically:

- The ring traversal direction convention (canonicalizing by atom index rather than 3D handedness) follows PLATON's PLA078.
- The estimated standard deviations of the ring puckering parameters are propagated from atomic fractional-coordinate e.s.d.s following PLATON's PLA095, which implements:

  > Rolf Norrestam,  
  > "Estimates of the standard deviations of ring-puckering coordinates",  
  > *Acta Cryst.* **1981**, *A37*, 764-765.  
  > https://doi.org/10.1107/S0567739481001666

- The Evans-Boeyens decomposition was additionally cross-checked against PLATON's PLA218-225 output.