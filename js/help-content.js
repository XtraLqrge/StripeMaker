/* StripeMaker User Guide: the Help window's table of contents and topic pages,
   written like a macOS user guide. Topic HTML is static and trusted. Tokens:
   [[Mod-Z]] is a key combination (Command-Z on a Mac, Ctrl+Z elsewhere),
   {icon:name} is an inline toolbar icon, and <a href="#topic"> links another
   topic. Help explains how to use the app; it never gives design advice,
   recommended dimensions, or standards citations (see AGENTS.md). */
(() => {
  const topics = {};
  const T = (id, title, html, see = []) => { topics[id] = { id, title, html, see }; return id; };

  const toc = [
    T('welcome', 'Welcome', `
<p class="lead">Redesign any street right on top of a photo of it.</p>
<p>With StripeMaker, you bring in an aerial photo of a road, then draw new lanes, medians, intersections, roundabouts, pavement markings, and signs over it, all at true size. When you’re done, you can watch traffic drive your design and download a plan to share.</p>
<h2>Draw roads click by click</h2>
<p>Click where a road starts and each place it bends. Lanes, lane lines, and edge lines appear as you go. <a href="#draw-road">Draw a road</a></p>
<h2>Build intersections and roundabouts in seconds</h2>
<p>Drop in a complete intersection or roundabout, then shape it by dragging. <a href="#intersections">Add an intersection</a></p>
<h2>Mark every lane</h2>
<p>Place arrows, words, crosswalks, and colored pavement exactly where drivers will see them. <a href="#lateral">Place arrows, words, and symbols</a></p>
<h2>See it in motion</h2>
<p>Add traffic, set speed limits and signals, and press Play. <a href="#spawns">Add traffic</a></p>
<p>To browse the StripeMaker User Guide, click a topic in the sidebar, or enter a word or phrase in the search field.</p>`),

    T('what-is', 'What is StripeMaker?', `
<p>StripeMaker is a tool for redesigning roads, highways, and streets. You start with a <em>sheet</em>, an aerial photo or plan of the place you want to change, and draw your design on top of it.</p>
<p>Everything you draw is true to size: a lane drawn on a sheet is exactly as wide as that lane would be on the ground. That’s why each sheet needs a scale before you can draw on it. Photos saved as GeoTIFF files already have one; for other images, you <a href="#set-scale">set the scale</a> yourself.</p>
<p>The toolbar opens on the right by default. To move it to the top or bottom, use “Config bar position” on the General page in Settings.</p>
<ul>
<li><em>Sheets {icon:layers}:</em> Add, organize, and scale sheets, and manage projects.</li>
<li><em>Elements {icon:road}:</em> Draw roads, medians, bike lanes, and sidewalks.</li>
<li><em>Markings {icon:edit_road}:</em> Add arrows, words, crosswalks, and lines.</li>
<li><em>Intersections {icon:add_road}:</em> Add intersections and roundabouts.</li>
<li><em>Signs {icon:signpost}:</em> Call out signs and add text labels.</li>
<li><em>Simulator {icon:directions_car}:</em> Watch traffic drive your design.</li>
<li><em>Levels {icon:flyover}:</em> Build bridges and overpasses.</li>
<li><em>Select {icon:arrow_selector_tool}, Export {icon:download}, and Settings {icon:settings}:</em> Edit several things at once, save your plan, and customize StripeMaker.</li>
</ul>
<p>StripeMaker saves your work in this browser automatically as you go.</p>`, ['get-started']),

    T('get-started', 'Get started', `
<p>Here’s how to make your first plan, from a photo to a finished download.</p>
<ol>
<li>Click Sheets {icon:layers} in the toolbar, then click Upload Sheet and choose an aerial photo of your road.
<p>Don’t have a photo yet? Click New Blank Sheet to start with an empty sheet that’s already to scale.</p></li>
<li>If your photo is a JPEG or PNG file, click Set Scale and measure something on it. See <a href="#set-scale">Set a sheet’s scale</a>.</li>
<li>Click Elements {icon:road}, choose Road from the Add menu, then click {icon:add}.</li>
<li>Click where the road starts, then click each place it bends. Double-click to finish.</li>
<li>Click Markings {icon:edit_road}, click Choose Marking, pick an arrow, then click a lane to place it.</li>
<li>Click Download {icon:download}, choose PNG or PDF, then click Download Sheet.</li>
</ol>
<p>Made a mistake? Press [[Mod-Z]] to undo it.</p>`, ['draw-road', 'intersections', 'download']),

    { title: 'Work with projects and sheets', topics: [
      T('add-sheets', 'Add sheets', `
<p>A sheet is an image of the place you’re redesigning, usually an aerial photo. You can add as many sheets to a project as you need.</p>
<h2>Upload a photo</h2>
<ol>
<li>Click Sheets {icon:layers} in the toolbar.</li>
<li>Click Upload Sheet, then choose one or more GeoTIFF (.tif), JPEG, or PNG files.</li>
</ol>
<p>GeoTIFF files carry their own scale, so you can start drawing right away. JPEG and PNG files need a scale first. See <a href="#set-scale">Set a sheet’s scale</a>.</p>
<hr>
<h2>Start with a blank sheet</h2>
<p>Click Sheets {icon:layers}, then click New Blank Sheet. A blank sheet gives you about a mile of open space in every direction and is already to scale, so it’s perfect for sketching an idea.</p>
<hr>
<h2>Find aerial photos of your road</h2>
<p>Many states and counties publish free aerial photos. Click Sheets {icon:layers}, then click How to get sheets for step-by-step instructions on finding and downloading them.</p>
<p class="note"><strong>Note:</strong> StripeMaker never downloads imagery from map services for you. You choose and download your own sheets.</p>`, ['set-scale', 'organize-sheets']),

      T('set-scale', 'Set a sheet’s scale', `
<p>StripeMaker draws every lane and marking at true size, so it needs to know how big your sheet is. GeoTIFF files include this information; for JPEG and PNG files, you measure something on the sheet.</p>
<ol>
<li>Click Sheets {icon:layers} in the toolbar, select the sheet, then click Set Scale.
<p>Two yellow points appear on the sheet, joined by a line.</p></li>
<li>Zoom in, then drag the points to each end of something you know the length of, such as across a travel lane.
<p>To move a point precisely, click it, then press the arrow keys.</p></li>
<li>Enter that length in inches, then click Apply.</li>
</ol>
<p>To leave without changing the scale, click Cancel or press Escape. You can set the scale again at any time; it replaces the scale from a GeoTIFF file.</p>`, ['add-sheets']),

      T('organize-sheets', 'Organize sheets', `
<p>The Sheets list shows every sheet in the current project. Click a sheet to work on it.</p>
<p>Click Sheets {icon:layers} in the toolbar, then do any of the following:</p>
<ul>
<li><em>Rename a sheet:</em> Select the sheet, then type a new name in the Name field. The new name also appears at the top of downloads.</li>
<li><em>Reorder sheets:</em> Drag a sheet up or down in the list. On a touch screen, touch and hold a sheet, then drag it.</li>
<li><em>Remove a sheet:</em> Select the sheet, then click Remove. Everything drawn on it is removed too, so <a href="#projects">export a copy</a> first if you might want it later.</li>
</ul>`, ['projects', 'navigate']),

      T('projects', 'Work with projects', `
<p>A project holds a set of sheets. You can keep several projects open and switch between them; each one has its own sheets, views, and undo history.</p>
<p>Click Sheets {icon:layers} in the toolbar, then do any of the following:</p>
<ul>
<li><em>Create a project:</em> Click New Project, then enter a name in the “Project name” field.</li>
<li><em>Switch projects:</em> Choose a project from the Project menu.</li>
<li><em>Close a project:</em> Click Close Project. The project stays in this browser; to bring it back, choose it from the Reopen menu.</li>
<li><em>Open a project file:</em> Click Open Project JSON, then choose one or more project files. Each file opens as its own project.</li>
<li><em>Add another project’s sheets to this one:</em> Click Import Project JSON, then choose a file. To use the app settings saved in the file too, select “Use imported app settings” first.</li>
</ul>
<hr>
<h2>Save a copy of a project</h2>
<ol>
<li>Click Download {icon:download} in the toolbar.</li>
<li>Choose whether to include all sheets in the project or only the selected sheet.</li>
<li>Click Export Project JSON.</li>
</ol>
<p>The file includes your original images, roads, markings, and settings, so anyone with StripeMaker can open it and keep editing.</p>`, ['download']),

      T('navigate', 'Zoom and move around a sheet', `
<p>Do any of the following:</p>
<ul>
<li><em>Zoom:</em> Pinch on a trackpad or touch screen, scroll with a mouse wheel, or press the Equal Sign (=) or Minus Sign (−) key.</li>
<li><em>Move around:</em> Drag the sheet, or scroll with two fingers on a trackpad.</li>
<li><em>See the whole sheet:</em> Press F.</li>
<li><em>Hide every menu:</em> Press F1 for an uncluttered view of your plan. Press F1 again to bring the menus back.</li>
</ul>
<p class="tip"><strong>Tip:</strong> If your mouse wheel moves the sheet when you want to zoom (or the other way around), change the Scroll wheel setting. See <a href="#customize">Customize StripeMaker</a>.</p>`),
    ] },

    { title: 'Draw roads', topics: [
      T('draw-road', 'Draw a road', `
<p>In StripeMaker, a road is a group of lanes that travel together in one direction. You draw a road one point at a time, and StripeMaker adds the lane lines and edge lines as you go.</p>
<ol>
<li>Click Elements {icon:road} in the toolbar.</li>
<li>Set Lanes and “Lane width (ft)” for the new road.</li>
<li>Choose Road from the Add menu, then click {icon:add}.</li>
<li>Click where the road starts, then click each place the road bends.
<p>Each click adds a section joined to the one before it. Shift-click places an intermediate node at the pointer and keeps drawing, even near an existing road.</p></li>
<li>To finish, double-click or press Escape.
<p>You can also finish by clicking another road’s lane node or edge line; your road joins it there.</p></li>
</ol>
<p>To finish with a direct connection to an existing road’s edge lane, hold Alt (Option on Mac) while clicking its edge line.</p>
<p>Traffic flows from the point you clicked first toward the point you clicked last. Small arrows on the lane nodes show which way each lane goes.</p>
<hr>
<h2>Change a road</h2>
<p>Click a road to select it, then do any of the following:</p>
<ul>
<li><em>Change the number of lanes or their width:</em> Change Lanes or “Lane width (ft)” in the Elements panel.</li>
<li><em>Delete the road:</em> Click Delete, or press Delete on your keyboard.</li>
<li><em>Open the road’s settings from anywhere:</em> Double-click the road.</li>
</ul>`, ['two-way', 'join-roads', 'curves']),

      T('two-way', 'Make two-way roads', `
<h2>Add shoulders</h2>
<p>Select a road, then enter widths in “Left shoulder (ft)” and “Right shoulder (ft).” Choose Asphalt or Concrete in “Shoulder surface.” On a two-way road, the two fields are its two outer edges. Medians and crosswalks snap to the shoulder’s edge.</p>
<p>A two-way road is two one-way roads side by side, edited as one. The line between them is a double yellow line, or a median.</p>
<h2>Draw a two-way road</h2>
<ol>
<li>Click Elements {icon:road} in the toolbar.</li>
<li>Set Lanes to the number of lanes in one direction, and “Opposite lanes” to the number in the other.</li>
<li>Choose Road from the Add menu, click {icon:add}, then click along the road’s centerline.</li>
</ol>
<hr>
<h2>Change a two-way road</h2>
<p>Click either side of the road to select it, then do any of the following:</p>
<ul>
<li><em>Separate the two directions with a median:</em> Enter a width in “Median (ft).” Both sides still move together. Enter 0 to go back to a double yellow line.</li>
<li><em>Make the road one-way:</em> Set “Opposite lanes” to 0.</li>
<li><em>Edit each direction on its own:</em> Click Split into One-Way Roads. Each side then moves and curves independently.</li>
</ul>
<p>To make a one-way road two-way, select it, then set “Opposite lanes.” You can also drag a lane node of one road onto a lane node of a road going the other way to pair them.</p>`, ['draw-road', 'lanes']),

      T('join-roads', 'Move and join roads', `
<p>Each lane has a <em>lane node</em> at each end. Lane nodes appear whenever the Elements panel is open, in a color that matches their road.</p>
<p>Click Elements {icon:road} in the toolbar, then do any of the following:</p>
<ul>
<li><em>Move a road end:</em> Drag any of its lane nodes. All of the road’s lanes at that end move together, and anything joined there follows.</li>
<li><em>Join two roads:</em> Drag the lane node at the end of one road onto a lane node at the start of another. The roads line up and stay joined.</li>
<li><em>Pull a road end free:</em> Hold down [[Alt]] while you drag a lane node.</li>
<li><em>Split a road in two:</em> Double-click the road where you want to split it. The two pieces stay joined.</li>
<li><em>Branch a ramp off a road:</em> While drawing, start or end your road on another road’s edge line. StripeMaker cuts that road and adds your lanes beside it, with a gore between them.</li>
<li><em>Feed a ramp straight into the outside lane:</em> Drag a lane node onto another road’s edge line.</li>
</ul>
<hr>
<h2>Use the lane node menu</h2>
<p>Right-click a lane node (or Control-click it) to see common actions for that road end, such as Curve This End, Straighten, Continue Road From Here, Pull End Free, the lane’s taper, Make Two-Way, and Delete. To open the menu from the keyboard, select a lane node and press Shift-F10.</p>`, ['curves', 'lanes']),

      T('curves', 'Curve roads', `
<p>You can bend a road freely with handles, or give it an exact circular arc or spiral.</p>
<h2>Curve a road with handles</h2>
<ol>
<li>Click Elements {icon:road} in the toolbar.</li>
<li>Double-click a lane node to show its curve handle.</li>
<li>Drag the handle.</li>
</ol>
<p>Moving a handle turns the whole joint, so roads joined there stay lined up. To turn only one road end, hold down [[Alt]] while you drag, or select “Curve joined ends independently.” To straighten an end again, double-click its handle.</p>
<hr>
<h2>Use an exact curve</h2>
<p>Select a road, then choose an option from the Curve menu:</p>
<ul>
<li><em>Circular arc:</em> A curve with one constant radius. Drag the angle or radius handle, or enter values in “Curve angle” and Radius.</li>
<li><em>Clothoid:</em> A curve that tightens gradually from one end to the other. Drag its angle handle to change it.</li>
<li><em>Freeform:</em> Go back to curving with handles.</li>
</ul>
<p>When a curved road splits off and rejoins other roads, select “Fit split/merge arcs” to fit the arc to them.</p>`, ['join-roads']),

      T('lanes', 'Add, taper, and widen lanes', `
<p>Select a road, then do any of the following:</p>
<ul>
<li><em>Add a lane:</em> Click the small + triangle just outside either edge of the road.</li>
<li><em>Taper a lane:</em> Click the lane’s node, then choose Taper and enter a length. At a road’s end, the lane narrows to nothing; at its start, the lane widens from nothing. A wedge badge marks each tapered lane end.</li>
<li><em>Give each lane its own width:</em> Select “Per Lane widths,” then click a lane node and set that lane’s width at each end.</li>
<li><em>Change a lane’s type:</em> Click the lane’s node, then choose Travel lane, Bike lane, or Buffered bike lane from the “Lane type” menu.</li>
</ul>
<hr>
<h2>Taper lanes automatically</h2>
<p>Lane reductions are marked with dotted interchange lines. The divider of a lane addition stays blank through the taper. Settings › General lets you turn off “Align lane dashes across lanes.”</p>
<p>Where road sections continue through a join, their lanes meet at matching widths and gradually return to their set widths. A wider shoulder tapers down to meet the narrower shoulder.</p>
<p>Select “Auto tapers” in the Elements panel. Lanes that start or end without continuing into another road then taper on their own. This setting is saved with each sheet.</p>`, ['bike-lanes']),

      T('match-lines', 'Continue a road onto another sheet', `
<p>When a road runs off the edge of one sheet and onto another, match lines connect the two.</p>
<ol>
<li>Click Elements {icon:road} in the toolbar, choose “Match line” from the Add menu, then click {icon:add}.</li>
<li>Click Add Match Line, then click each road end at the edge of the sheet. For a two-way road, click both directions.</li>
<li>Click Use Selected Road Ends, then switch to the other sheet in Sheets {icon:layers}.</li>
<li>Click where the match line goes on the other sheet.
<p>StripeMaker draws the continuing roads there, with the same lanes and widths.</p></li>
</ol>
<p>To jump between sheets, click a match line. To rename or delete a pair, select it in the Match Lines list. Deleting a pair keeps its roads.</p>`),
    ] },

    { title: 'Medians, gores, and bike lanes', topics: [
      T('medians', 'Add medians', `
<p>Medians fill the space between roads with grass, concrete, or paint.</p>
<h2>Fill an area in one click</h2>
<ol>
<li>Click Elements {icon:road} in the toolbar, choose Median from the Add menu, then click {icon:add}.</li>
<li>Move the pointer into a space closed in by pavement.
<p>The pointer becomes a paint bucket and the area is outlined.</p></li>
<li>Click to fill it.</li>
</ol>
<hr>
<h2>Draw a median corner by corner</h2>
<ol>
<li>Click Elements {icon:road}, choose Median from the Add menu, then click {icon:add}.</li>
<li>Click each corner of the median.
<p>Corners snap to road edges, gores, and other medians, and corners on a road edge move with the road.</p></li>
<li>To finish, click the first corner, double-click, or press Return.</li>
</ol>
<hr>
<h2>Change a median</h2>
<p>Click a median to select it, then do any of the following:</p>
<ul>
<li><em>Choose a surface:</em> Choose Grass, Concrete, or Painted. For a painted median, choose its color, stripe direction, and spacing.</li>
<li><em>Use one-direction white stripes:</em> Where a median, its padding, or a gore is striped white, choose One direction from White stripes to draw parallel diagonal stripes instead of chevrons.</li>
<li><em>Move a corner:</em> Drag its square handle. Medians can share corners; dragging a shared corner moves every median that uses it.</li>
<li><em>Curve an edge:</em> Double-click a corner to make it a curve point, then drag its round handles. Hold down [[Alt]] to move one handle on its own.</li>
<li><em>Remove a corner:</em> Click the corner, then press Delete.</li>
</ul>
<h2>Add external/extra pavement</h2>
<p>External/extra pavement adds drivable asphalt beyond the roads and intersections, such as a U-turn loon.</p>
<ol>
<li>Click Elements {icon:road}, choose External/extra pavement from the Add menu, then click {icon:add}.</li>
<li>Click each corner, or point inside an area closed in by pavement to fill it in one click. Corners snap and curve like a median's.</li>
</ol>
<p>Intersection movements can use it: drag a movement's curve out over the pavement, and simulated cars follow it. To mark its edges, open Markings {icon:edit_road}, choose Longitudinal, then drag along the pavement's edge.</p>`, ['median-noses', 'gores']),

      T('median-noses', 'Round median noses and add padding', `
<p>Grass and concrete medians can have rounded noses and a band of flush pavement around them.</p>
<p>Click a grass or concrete median to select it, then do any of the following:</p>
<ul>
<li><em>Round a nose:</em> Drag the small round handle just inside a sharp corner back from the tip. The area ahead of the nose becomes a painted gore. To make the corner sharp again, select the handle and press Delete.</li>
<li><em>Choose how the gore is painted:</em> In the panel, choose white chevrons, yellow diagonals, or no paint for each rounded corner.</li>
<li><em>Add padding:</em> Enter a width in Padding. The surface pulls back inside the outline, leaving flush pavement.</li>
<li><em>Stripe the padding:</em> Select “Mark padding.”</li>
</ul>`, ['medians']),

      T('gores', 'Mark gores', `
<p>Wherever two roads split apart or come together, a gore icon appears at the tip between them.</p>
<ol>
<li>Click Elements {icon:road} in the toolbar.</li>
<li>Drag the gore icon along the gore.
<p>StripeMaker paves and paints the gore from the tip to the icon: chevrons between roads going the same way, diagonals between roads going opposite ways.</p></li>
</ol>
<p>To change the stripe spacing, click the marked gore, then drag the spacing slider. To remove the marking, drag the icon back to the tip, or click Remove Marking.</p>`, ['medians']),

      T('bike-lanes', 'Add bike lanes', `
<p>Bike lanes can run along a road or stand on their own.</p>
<h2>Add a bike lane to a road</h2>
<ol>
<li>Click Elements {icon:road} in the toolbar, then click a road to select it.</li>
<li>Choose “Bike lane on selected road” from the Add menu, then click {icon:add}.
<p>The bike lane runs along the road’s right edge, on both sides of a two-way road.</p></li>
</ol>
<p>To switch between a buffered bike lane (two lines) and a plain one (one line), select or deselect “Buffered bike lane.”</p>
<hr>
<h2>Add a two-way bike track</h2>
<p>Select a road, choose “Two-way track on selected road” from the Add menu, then click {icon:add}.</p>
<hr>
<h2>Draw a standalone bike lane</h2>
<p>Choose “Standalone bike lane” or “Standalone two-way bike track” from the Add menu, click {icon:add}, then click along its route. Double-click to finish.</p>
<hr>
<h2>Bike lanes that follow your design</h2>
<p>As you edit, StripeMaker keeps bike lanes connected. When a turn lane starts outside a bike lane, the bike lane moves over so it runs between the through lanes and the turn lane, and its lines turn dotted where cars cross.</p>`, ['bike-conflicts', 'colored-pavement']),

      T('bike-conflicts', 'Mark where traffic crosses a bike lane', `
<p>When you select a road with a bike lane, Bike lane conflicts appears near the top of the Elements panel.</p>
<ol>
<li>Click Elements {icon:road} in the toolbar, then click a road that has a bike lane.</li>
<li>If the road has more than one bike lane, choose one from the “Bike lane” menu.</li>
<li>Choose the layout that matches your road from the Situation menu.
<p>The panel tells you whether conflict striping is on, or what connection is missing.</p></li>
</ol>
<p>Do any of the following:</p>
<ul>
<li><em>Add a turn lane outside the bike lane:</em> Click Add Outside Turn Lane, or Shift-click the + beside the bike lane.</li>
<li><em>Paint the crossing green:</em> Use the green bike lane across a conflict in Markings. See <a href="#colored-pavement">Paint colored pavement</a>.</li>
</ul>`, ['bike-lanes', 'colored-pavement']),

      T('sidewalks', 'Draw sidewalks and shared use paths', `
<p>Sidewalks and shared use paths are drawn and edited just like roads, but they stand on their own: they have no lanes or lines, and traffic doesn’t use them. Sidewalks are concrete; shared use paths are asphalt.</p>
<ol>
<li>Click Elements {icon:road} in the toolbar.</li>
<li>Choose Sidewalk from the Add menu, then click {icon:add}.</li>
<li>Choose Sidewalk or Shared use path from the Type menu, and enter a width.</li>
<li>Click where the sidewalk starts, then each place it bends. Double-click or press Esc to finish.</li>
</ol>
<p>Do any of the following:</p>
<ul>
<li><em>Meet a crosswalk:</em> Click (or drag a sidewalk’s node) on either end of a crosswalk. The sidewalk starts at the curb in line with the crosswalk, carrying straight on from it away from the street.</li>
<li><em>Join two sidewalks:</em> Click another sidewalk’s node while drawing, or drag a node onto it. Any end can join any other end.</li>
<li><em>Change a sidewalk:</em> Click it, then change its type or width. Drag its nodes to move it, double-click a node to curve that end, or right-click a node for more actions.</li>
<li><em>Split a sidewalk:</em> With Elements open, double-click it where you want to split it.</li>
</ul>
<p class="note"><strong>Note:</strong> Roads always draw on top of sidewalks, so a road crossing a sidewalk covers it. Add a crosswalk where people cross.</p>`, ['draw-road', 'crosswalks']),
    ] },

    { title: 'Add markings', topics: [
      T('lateral', 'Place arrows, words, and symbols', `
<p>Markings stay centered in their lane and move with the road.</p>
<ol>
<li>Click Markings {icon:edit_road} in the toolbar, then click Lateral.</li>
<li>Click Choose Marking, then search for or pick a marking.</li>
<li>Move the pointer over a lane to preview the marking, then click to place it.
<p>To place the marking in every lane going that way, hold down Shift as you click, or select “Extend across all lanes.”</p></li>
</ol>
<hr>
<h2>Change a marking</h2>
<p>Click a marking to select it, then do any of the following:</p>
<ul>
<li><em>Move it:</em> Drag its round handle, or press the arrow keys. Up Arrow and Down Arrow move it along the lane; Left Arrow and Right Arrow move it to the next lane. Hold down Shift to move it farther.</li>
<li><em>Repeat it down the lane:</em> Drag its square handle upstream, then set the spacing.</li>
<li><em>Add a black border:</em> Select “High contrast.”</li>
<li><em>Mark a roundabout approach:</em> For a through, left, or combined arrow, select “Fish-hook arrow” to use the roundabout fish-hook arrow, and “Roundabout dot” to add the oval for the central island.</li>
<li><em>Spell out a message:</em> Choose Word marking, then type. Press Return to start a new line.</li>
<li><em>Change a route shield’s number:</em> Enter it in the panel.</li>
<li><em>Delete it:</em> Click Delete, or press Delete on your keyboard.</li>
</ul>
<hr>
<h2>Use your own artwork</h2>
<p>Click Choose Marking, then click + Custom Marking at the end of the list and choose an image.</p>
<p class="tip"><strong>Tip:</strong> Click the star {icon:star} on any marking in the picker to keep it at the top of the list.</p>`, ['crosswalks', 'lines']),

      T('crosswalks', 'Add stop lines and crosswalks', `
<h2>Add a stop line or yield line</h2>
<ol>
<li>Click Markings {icon:edit_road} in the toolbar, click Lateral, then click Choose Marking.</li>
<li>Choose “Stop line” or “Yield line.”</li>
<li>Click near the end of a lane. The line snaps to the lane’s end.</li>
</ol>
<hr>
<h2>Add a crosswalk</h2>
<ol>
<li>Click Choose Marking, then choose Crosswalk.</li>
<li>Click one edge of the road, then click the other edge.
<p>To cross every lane going one way, Shift-click a lane instead.</p></li>
</ol>
<p>Select a crosswalk, then do any of the following:</p>
<ul>
<li><em>Move an end:</em> Drag it.</li>
<li><em>Change the width:</em> Drag the Width slider.</li>
<li><em>Use bars instead of two lines:</em> Select “Enhanced crosswalk.” To set the bars at an angle, select “Force bars,” then set the angle.</li>
<li><em>Add a decorative surface:</em> Select “Aesthetic treatment,” then choose a pattern and color.</li>
</ul>`, ['lateral']),

      T('colored-pavement', 'Paint colored pavement', `
<p>You can paint a lane green for bikes or red for buses, even across several joined roads.</p>
<ol>
<li>Click Markings {icon:edit_road} in the toolbar, click Lateral, then click Choose Marking.</li>
<li>Choose a green bike lane or red bus lane from the Colored pavement category.</li>
<li>Click where the colored pavement starts on a lane, then click where it ends.</li>
</ol>
<p>To change its color or pattern later, right-click the colored pavement.</p>`, ['bike-conflicts']),

      T('lines', 'Change lane lines and edge lines', `
<p>Every lane line, edge line, and centerline can be changed, removed, or brought back.</p>
<ol>
<li>Click Markings {icon:edit_road} in the toolbar, then click Longitudinal.</li>
<li>Click a line on the road to select it.</li>
<li>Click Choose Marking, then choose a new style. Choose a color, width, or contrast if the style offers them.</li>
</ol>
<p>Do any of the following:</p>
<ul>
<li><em>Mark only part of a line:</em> Choose a style, then drag along the line.</li>
<li><em>Mark several lines at once:</em> Hold down Shift while you drag across the road.</li>
<li><em>Shorten a line:</em> Select it, then drag its end nodes. Or select an end and press the arrow keys.</li>
<li><em>Remove a line:</em> Select it, then press Delete, or choose No line.</li>
<li><em>Bring back the original line:</em> Select where the line used to be, then click Restore Default.</li>
<li><em>Use your own pattern:</em> Choose Custom marking, click Upload Image, then set its width, length, and how often it repeats.</li>
</ul>`, ['lateral']),
    ] },

    { title: 'Intersections and roundabouts', topics: [
      T('intersections', 'Add an intersection', `
<p>You build and edit intersections right on the sheet.</p>
<ol>
<li>Click Intersections {icon:add_road} in the toolbar, then click New Intersection.
<p>A new intersection appears in the middle of your view.</p></li>
<li>Enter a name for it.</li>
</ol>
<p>With the intersection selected, do any of the following:</p>
<ul>
<li><em>Add a leg:</em> Click Add Approach.</li>
<li><em>Move or turn an opening:</em> Drag one of its outer-edge handles. Hold down Shift to slide it without turning.</li>
<li><em>Change an approach’s lanes:</em> Click the approach’s number, then change its settings in the panel.</li>
<li><em>Round a corner:</em> Drag the corner’s handle. Drag it all the way in for a square corner.</li>
<li><em>Move the whole intersection:</em> Drag its pavement.</li>
<li><em>Delete it:</em> Click Delete in the panel.</li>
</ul>
<p>To make a copy, click Intersections {icon:add_road}, select the intersection in the list, then click Duplicate. To edit an intersection later, double-click it on the sheet.</p>`, ['movements', 'connect-intersection']),

      T('movements', 'Choose where each lane goes', `
<p>A new intersection has no movements. You draw each one to show where traffic in a lane can go.</p>
<ol>
<li>Click an intersection to select it.
<p>Lane arrows appear. A yellow question mark shows a lane that has nowhere to go yet.</p></li>
<li>Drag from an incoming lane’s arrow to the lane it should reach.</li>
</ol>
<p>Do any of the following:</p>
<ul>
<li><em>Bend a movement:</em> Drag its path. Click it to show its two tangent handles.</li>
<li><em>Send a movement to a different lane:</em> Drag its far end to the new lane.</li>
<li><em>Remove a movement:</em> Drag from the lane’s arrow to a lane it already reaches, then release. Or select it and click Delete Movement.</li>
<li><em>See another approach’s movements:</em> Click that approach’s number.</li>
</ul>`, ['intersections']),

      T('intersection-medians', 'Add islands to an intersection', `
<p>Select an intersection, then do any of the following:</p>
<ul>
<li><em>Add a median to an approach:</em> Click the + just outside the approach’s opening, between the lanes where the median goes.</li>
<li><em>Change a median’s width:</em> Drag its square handle. Drag it to zero to remove it.</li>
<li><em>Draw an island anywhere inside the intersection:</em> In Elements, click Add Median. Dashed movement edges appear inside intersections; click where they cross for each corner, then click the first corner again. Sides between two crossings on the same movement edge follow that edge’s curve. The island belongs to the intersection and moves with it.</li>
<li><em>Choose a surface:</em> Choose Grass, Concrete, or Painted from the Surface menu.</li>
</ul>`, ['medians']),

      T('connect-intersection', 'Connect roads to an intersection', `
<p>Do any of the following:</p>
<ul>
<li><em>Connect a road:</em> With Elements {icon:road} open, drag the road’s lane node onto an approach lane going the same way. The road snaps into place and moves with the intersection from then on.</li>
<li><em>Draw a road from an intersection:</em> While drawing a road, start at an approach’s outgoing lane, or finish on an incoming lane.</li>
<li><em>Turn a crossing into an intersection:</em> Right-click where two roads cross, then choose Make Intersection. Both roads are cut back and connected to a new intersection.</li>
<li><em>Join several crossings into one intersection:</em> Select the roads in Select {icon:arrow_selector_tool} mode, then click Make Intersection.</li>
</ul>
<p>To disconnect a road, drag its lane node away from the intersection.</p>`, ['intersections', 'bridges']),

      T('roundabouts', 'Add a roundabout', `
<ol>
<li>Click Intersections {icon:add_road} in the toolbar, then click New Roundabout.
<p>A single-lane, four-leg roundabout appears.</p></li>
</ol>
<p>With the roundabout selected, do any of the following:</p>
<ul>
<li><em>Make a mini-roundabout:</em> Choose Mini-roundabout from the “Roundabout type” menu.</li>
<li><em>Change its shape:</em> Choose Circle, Oval, or Peanut from the Shape menu. Drag the square handles at the ends of an oval or peanut to stretch it.</li>
<li><em>Resize it:</em> Drag the square handle on the circle. Connected roads follow.</li>
<li><em>Choose where each entry lane can exit:</em> Drag from an entry arrow to an exit, or select exits in the panel. Circulating lanes, lines, and arrows update to match.</li>
<li><em>Add or remove approaches:</em> Click Add Approach, or select an approach and click Delete Approach.</li>
</ul>`, ['roundabout-approaches']),

      T('roundabout-approaches', 'Shape roundabout approaches', `
<p>Click an approach’s number to select it, then do any of the following:</p>
<ul>
<li><em>Bend the whole approach:</em> Drag the handle at the far end of its median. Double-click the handle to show curve controls for both ends.</li>
<li><em>Curve the entry or exit side:</em> Drag the square curve handles that appear for the selected approach.</li>
<li><em>Move the median’s corners:</em> Drag the square corner handles.</li>
<li><em>Add a lane:</em> Click the + beside the opening.</li>
<li><em>Keep drivers in their lanes:</em> Click the + just before YIELD between two entry lanes to add a gore. Choose Painted or Curbed for it.</li>
<li><em>Move the yield line back:</em> Drag the square handle on the yield line. Its words and arrows move with it.</li>
</ul>
<p>To undo curve changes, click Reset Entry Curve, Reset Exit Curve, or Straighten Whole Approach.</p>`, ['roundabouts']),
    ] },

    { title: 'Signs', topics: [
      T('signs', 'Add a sign', `
<p>Each sign appears as a callout, with an arrow pointing to where the sign stands.</p>
<ol>
<li>Click Signs {icon:signpost} in the toolbar, then click Choose Sign.</li>
<li>Search by name or code, then choose a sign.</li>
<li>Click Add Sign, click where the sign stands, then click where you want its face.</li>
</ol>
<p>Click a sign to select it, then do any of the following:</p>
<ul>
<li><em>Change its legend:</em> Enter route numbers or words in the panel.</li>
<li><em>Move it:</em> Drag the face or the arrow tip.</li>
<li><em>Rotate the face:</em> Drag the “Face rotation” slider.</li>
<li><em>Turn the arrowhead:</em> Drag the handle beside the arrow tip.</li>
<li><em>Make it bigger or smaller:</em> Change “Callout size.”</li>
<li><em>Delete it:</em> Click Delete, or press Delete on your keyboard.</li>
</ul>
<p class="tip"><strong>Tip:</strong> Click the star {icon:star} on a sign in the picker to keep it at the top.</p>`, ['custom-signs', 'assemblies']),

      T('custom-signs', 'Use your own signs and text', `
<p>Do any of the following:</p>
<ul>
<li><em>Use an image as a sign:</em> Click Signs {icon:signpost}, click Upload Sign, then choose an image. Or copy an image and press [[Mod-V]] in StripeMaker.</li>
<li><em>Add a text label:</em> Click Add Text, place it like a sign, then type your text in the panel. Text uses the same lettering as downloads.</li>
</ul>`, ['signs']),

      T('assemblies', 'Build a sign assembly', `
<p>An assembly stacks several signs on one post.</p>
<ol>
<li>Click a sign to select it, then click Assembly Editor.</li>
<li>Click a + beside a sign, then choose the sign to add there.</li>
</ol>
<p>Do any of the following:</p>
<ul>
<li><em>Rearrange signs:</em> Drag a sign onto another to swap them.</li>
<li><em>Copy a sign:</em> Select it, then click Duplicate.</li>
<li><em>Line up a sign in its space:</em> Choose an option from the Alignment menu.</li>
<li><em>Remove a sign:</em> Drag it onto Remove.</li>
</ul>
<p>To go back, click Back to Signs.</p>`, ['signs']),
    ] },

    { title: 'Simulate traffic', topics: [
      T('spawns', 'Add traffic', `
<p>Cars enter at spawn points and drive to the exits you choose.</p>
<ol>
<li>Click Simulator {icon:directions_car} in the toolbar.</li>
<li>Click Create Vehicle Spawn Point, then click a road’s open start.</li>
<li>Drag the spawn point onto an exit road.
<p>An arrow shows the route. Add as many routes as you like.</p></li>
</ol>
<p>Click a spawn point to select it, then do any of the following:</p>
<ul>
<li><em>Set how much traffic enters:</em> Enter an amount in Output, then choose per second, minute, hour, or day, or AADT.</li>
<li><em>Split traffic between lanes:</em> Drag each lane’s slider. The others adjust so the total stays at 100%.</li>
<li><em>Split traffic between routes:</em> Enter a share or a volume for each route.</li>
<li><em>Remove a route:</em> Click its arrow, then click Remove Exit Route.</li>
<li><em>Remove the spawn point:</em> Click Remove Spawn Point.</li>
</ul>`, ['run-sim', 'speed-zones']),

      T('speed-zones', 'Set speed limits', `
<p>Every road starts with a 30 mph limit until you change it.</p>
<ol>
<li>Click Simulator {icon:directions_car}, then click Modify Speed Zones.</li>
<li>Drag along a road.</li>
<li>Set the limit with the slider or by entering a number.</li>
</ol>
<p>To change a zone later, click it. To remove it, click Remove Speed Zone. Press Escape when you’re done.</p>`, ['spawns']),

      T('stop-yield', 'Add STOP and YIELD control', `
<p>Painted lines don’t control traffic on their own. To make cars stop or yield at a line, add a control to it.</p>
<ol>
<li>Click Simulator {icon:directions_car} in the toolbar.</li>
<li>Click Add STOP control, then click a stop line. Or click Add YIELD control, then click a yield line.</li>
</ol>
<p>A control at an intersection links to it automatically. To change that, select the control and choose Automatic, Not linked, or a specific intersection. To remove it, click Remove Control.</p>`, ['signals']),

      T('signals', 'Set up traffic signals', `
<ol>
<li>Click Simulator {icon:directions_car}, click Add Traffic Signal, then click an intersection.</li>
<li>In the phase grid, choose each movement’s indication for each phase: Red, Green ball, Protected green arrow, Flashing yellow, or Flashing red arrow.</li>
<li>Set each phase’s green, yellow, and red times in its column header.</li>
</ol>
<p>Do any of the following:</p>
<ul>
<li><em>Choose how the signal runs:</em> Choose actuated, fixed, or coordinated timing.</li>
<li><em>Change the order of phases:</em> Drag a phase’s number left or right.</li>
<li><em>Add or omit a phase:</em> Click + or − in the grid.</li>
<li><em>Add a detector:</em> Drag along an incoming lane, then choose the phases it calls. Hold down Shift to cover every incoming lane of that approach.</li>
<li><em>Prohibit turns on red:</em> Select a movement, then select “No turn on red.”</li>
<li><em>Put a signal on a stop line without an intersection:</em> Click Add Signal control, then click the stop line.</li>
</ul>
<p>Hold the pointer over any signal setting to see what it does.</p>`, ['stop-yield', 'run-sim']),

      T('run-sim', 'Run the simulation', `
<p>Click Simulator {icon:directions_car} in the toolbar, then do any of the following:</p>
<ul>
<li><em>Start traffic:</em> Click Play.</li>
<li><em>Stop traffic:</em> Click Pause. Cars stay where they are.</li>
<li><em>Speed up time:</em> Drag the Playback slider. You can change it while traffic plays.</li>
<li><em>Change how drivers behave:</em> Drag the Temperature slider while paused. Higher temperatures make drivers more varied and quicker; lower temperatures make traffic calmer and more uniform.</li>
<li><em>See congestion, speeds, or waiting time:</em> Select Density, Speed, or “Time stopped.”</li>
<li><em>Tuck the panel away:</em> While traffic plays, click Minimize. Click Restore to bring the panel back.</li>
<li><em>Start over:</em> Click Clear Simulation.</li>
</ul>
<p class="note"><strong>Note:</strong> Settings that change traffic are locked while it plays. Pause first to change them.</p>`, ['spawns', 'signals']),
    ] },

    { title: 'Levels and bridges', topics: [
      T('bridges', 'Build bridges', `
<ol>
<li>Click Levels {icon:flyover} in the toolbar.
<p>Roads are tinted by level, so you can see what’s on top.</p></li>
<li>Drag along a road.
<p>That stretch rises one level above anything beneath it. Keep dragging to carry the bridge through joined roads.</p></li>
</ol>
<p>Click a bridge to select it, then do any of the following:</p>
<ul>
<li><em>Change its length:</em> Drag its end handles.</li>
<li><em>Change its level:</em> Choose a number from the Level menu.</li>
<li><em>Angle its ends:</em> Drag the Skew slider.</li>
<li><em>Remove it:</em> Click Remove Bridge.</li>
<li><em>Make a tunnel:</em> Option-drag (Alt-drag) along a road, or set a bridge’s Level to -1. The road is drawn as usual, with its markings slightly darker.</li>
</ul>
<p>To carry one road over another where they cross, right-click the crossing, then choose Grade Separate.</p>`, ['levels']),

      T('levels', 'Raise intersections and hide levels', `
<p>Do any of the following:</p>
<ul>
<li><em>Raise an intersection or median:</em> With Levels {icon:flyover} open, click the intersection or median, then choose its Level. An at-grade intersection created from two elevated roads inherits their shared level.</li>
<li><em>Work under a bridge:</em> Click Settings {icon:settings}, then choose a level from the “Hide levels above” menu. Downloads still include every level.</li>
<li><em>Add contrast to markings on bridges:</em> In Settings {icon:settings}, select “High contrast on elevated levels.”</li>
</ul>`, ['bridges']),
    ] },

    { title: 'Select and edit', topics: [
      T('select', 'Select items', `
<p>Click Select {icon:arrow_selector_tool} in the toolbar, then do any of the following:</p>
<ul>
<li><em>Select an item:</em> Click it.</li>
<li><em>Add or remove items:</em> Shift-click them.</li>
<li><em>Select everything in an area:</em> Drag across an empty part of the sheet.</li>
<li><em>Select everything:</em> Press [[Mod-A]], or click Select All.</li>
<li><em>Deselect:</em> Press Escape, or click Clear.</li>
</ul>
<p>Right-click anything, in any tool, to see actions for it, like Edit, Copy, Duplicate, and Delete. Double-click anything to open it in its editor.</p>
<p>Press Escape to step back one level at a time, for example from a movement to its approach to its intersection, and then to close the panel.</p>`, ['copy-paste']),

      T('copy-paste', 'Move, rotate, copy, and paste', `
<p>Select items, then do any of the following:</p>
<ul>
<li><em>Move them:</em> Drag any selected item, or press the arrow keys. Hold down Shift to move them farther.</li>
<li><em>Rotate them:</em> Press the Left Bracket ([) or Right Bracket (]) key, or click Rotate Left or Rotate Right.</li>
<li><em>Copy and paste them:</em> Press [[Mod-C]], move the pointer where you want them, then press [[Mod-V]]. You can paste onto another sheet.</li>
<li><em>Cut them:</em> Press [[Mod-X]].</li>
<li><em>Duplicate them:</em> Press [[Mod-D]].</li>
<li><em>Delete them:</em> Press Delete.</li>
</ul>`, ['select', 'undo']),

      T('undo', 'Undo, redo, and clear', `
<p>Do any of the following:</p>
<ul>
<li><em>Undo a change:</em> Press [[Mod-Z]], or click Undo {icon:undo}.</li>
<li><em>Redo a change:</em> Press [[Shift-Mod-Z]], or click Redo {icon:redo}.</li>
<li><em>Erase everything drawn on a sheet:</em> Click Clear all {icon:delete}, then confirm. The sheet’s image and scale stay, and you can undo it.</li>
</ul>
<p>StripeMaker remembers your last 100 changes until you reload the page.</p>`),
    ] },

    T('download', 'Download and share your plan', `
<p>You can download any sheet as a picture or a PDF, with the sheet’s name across the top.</p>
<ol>
<li>Select the sheet, then click Download {icon:download} in the toolbar.</li>
<li>Choose PNG or PDF.
<p>PDFs keep every road and marking sharp at any size, so they’re great for printing.</p></li>
<li>Drag the width slider to choose the size.</li>
<li>Click Download Sheet.</li>
</ol>
<hr>
<h2>Download part of a sheet</h2>
<ol>
<li>Click Download {icon:download}, then click Select Area.</li>
<li>Drag a box around the part you want.</li>
</ol>
<p>To choose a different part, click Reselect Area. To go back to the whole sheet, click Whole Sheet.</p>
<hr>
<h2>Share an editable copy</h2>
<p>To send a plan someone can keep editing, click Export Project JSON. See <a href="#projects">Work with projects</a>.</p>`),

    T('customize', 'Customize StripeMaker', `
<p>Settings apply to every sheet and are kept in this browser.</p>
<p>Click Settings {icon:settings} in the toolbar, then do any of the following:</p>
<ul>
<li><em>Choose what the scroll wheel does:</em> Choose Automatic, Zoom, or Pan. Pinching always zooms.</li>
<li><em>See the sheet through your drawing:</em> Drag the “Drawing opacity” slider.</li>
<li><em>Lighten or darken pavement:</em> Drag the “Pavement darkness” slider.</li>
<li><em>Make sign arrows thicker or thinner:</em> Drag the “Sign arrow thickness” slider.</li>
<li><em>Drive on the left:</em> Select “Left-hand traffic.” Your roads stay in place; traffic reverses.</li>
<li><em>Set marking defaults:</em> On the Defaults page, choose Lateral markings or Gore markings to set options for new markings.</li>
<li><em>Turn keyboard shortcuts off:</em> On the Shortcuts page, choose “Undo/Redo only” or None from the Keybinds menu.</li>
<li><em>Change a keyboard shortcut:</em> Click Shortcuts, click a shortcut, then press the new keys. Press Delete to clear it.</li>
</ul>
<hr>
<h2>Use dark mode</h2>
<p>StripeMaker matches your system’s appearance. To switch for now, click Dark mode {icon:dark_mode} in the toolbar. When your system changes to match, StripeMaker follows it again.</p>`, ['shortcuts']),

    T('shortcuts', 'Keyboard shortcuts', `
<p>You can change these shortcuts on the Shortcuts page in Settings {icon:settings}. Shortcuts without [[Mod]] don’t work while you’re typing in a field.</p>
<table>
<thead><tr><th scope="col">Action</th><th scope="col">Shortcut</th></tr></thead>
<tbody>
<tr><td>Open Sheets, Elements, Markings, Intersections, Signs, Simulator, or Levels</td><td>1–7</td></tr>
<tr><td>Open Download</td><td>8</td></tr>
<tr><td>Switch between dark and light mode</td><td>9</td></tr>
<tr><td>Open Select</td><td>0</td></tr>
<tr><td>Add a road</td><td>R</td></tr>
<tr><td>Add a median</td><td>M</td></tr>
<tr><td>Add a bike lane</td><td>B</td></tr>
<tr><td>Add an intersection</td><td>I</td></tr>
<tr><td>Open this guide</td><td>[[Shift-/]]</td></tr>
<tr><td>Close a menu or step back</td><td>Escape</td></tr>
<tr><td>Show or hide all menus</td><td>F1</td></tr>
<tr><td>Undo</td><td>[[Mod-Z]]</td></tr>
<tr><td>Redo</td><td>[[Shift-Mod-Z]]</td></tr>
<tr><td>Copy, cut, or paste</td><td>[[Mod-C]], [[Mod-X]], [[Mod-V]]</td></tr>
<tr><td>Duplicate</td><td>[[Mod-D]]</td></tr>
<tr><td>Select all</td><td>[[Mod-A]]</td></tr>
<tr><td>Rotate the selection</td><td>[ or ]</td></tr>
<tr><td>Clear all</td><td>[[Mod-Delete]]</td></tr>
<tr><td>Zoom in or out</td><td>= or −</td></tr>
<tr><td>See the whole sheet</td><td>F</td></tr>
</tbody>
</table>
<h2>In this guide</h2>
<table>
<tbody>
<tr><td>Go back or forward</td><td>[[Mod-[]] or [[Mod-]]]</td></tr>
<tr><td>Search</td><td>[[Mod-F]]</td></tr>
</tbody>
</table>`, ['customize']),

    T('credits', 'Credits and licenses', `
<p>StripeMaker’s interface comes from SignalMaker and SignMaker and is shared under the GNU General Public License, version 3.</p>
<ul>
<li><em>osifont:</em> Engineering lettering for titles and text labels, under the GPL-3 with font exception.</li>
<li><em>geotiff.js:</em> Reads GeoTIFF sheets, under the MIT License.</li>
<li><em>Inter, Overpass, and Material Symbols:</em> Interface type and icons from Google Fonts.</li>
</ul>
<p>Sign artwork and names come from the Federal Highway Administration’s Standard Highway Signs.</p>`),
  ];

  window.StripeMakerHelp = { title: 'StripeMaker User Guide', home: 'welcome', toc, topics };
})();
