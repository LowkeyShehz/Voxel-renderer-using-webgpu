
---

# Live demo: what to click

Before you start: open the app, choose **GPU Direct**, and keep the tab in front. About 5 minutes.

1. **Terrain.** Choose *CPU Greedy Meshing*, pick *Explosion*, set the radius to about 20 and click the terrain a few times. Point at the frame time in the top right corner. *"Every blast freezes the picture."*
2. Choose **GPU Direct** and do the same. *"Same explosions, no freeze."*
3. **Run correctness check.** *"The graphics card gives exactly the same mesh as the CPU."*
4. **Scene: Destructible castle.** Blast the gate, a tower and the main building. Turn the camera to look inside. Press *Reset scene*.
5. **Scene: CT skeleton.** Drag the **bone density** slider slowly to the right and back. Then pick *Explosion*, radius about 12, and click the skull. *"This is a real CT scan. It is for viewing, not for diagnosis."* Moving the slider brings back what you cut.
6. **Scene: Dam-break flood.** Press *Break the dam* and watch the water reach the village. Then blast a hole in the valley floor or place blocks: the water reacts. *Reset scene* and repeat it in CPU mode to show the difference.
7. If there is time: go back to the CT skeleton, switch to CPU mode and move the slider one step. It takes about a second.

If WebGPU does not work on the exam computer, only CPU mode is available. Use your own laptop or play the demo video.

# Questions they may ask

**What is a voxel?** A small cube in a 3D grid. A pixel is a square in a picture; a voxel is the same idea in 3D.

**What is greedy meshing?** Instead of drawing every small face, we join neighbouring faces into the biggest rectangle possible. Fewer shapes, faster drawing.

**Why is the graphics card faster?** The CPU does the work almost one step at a time. The graphics card has many small workers that each handle a slice at the same time.

**What does zero-copy mean?** The graphics card writes the mesh into its own memory and draws from there. The mesh never travels back to the CPU.

**What is the bit-run merge?** A row of faces is stored as zeros and ones. One instruction finds a whole group of ones, so we handle up to 32 faces at once.

**How do you know the result is correct?** We compare every rectangle with the CPU result: in the automatic tests and in the check inside the app.

**Medical software usually uses ray casting. Why do you use a mesh?** Ray casting shows soft tissue well. For a clear surface like bone, a mesh works too, and a surface mesh is also what 3D printing needs. We show the bone surface only.

**Where does the CT scan come from?** The Visible Human Project of the US National Library of Medicine. We downloaded 626 slices, every third millimetre, and kept only the bone. We removed the scanner table, and corrected two places where the body had been moved between scans. The elbows are missing because they were outside the scanner's view.

**What are Hounsfield units?** The density scale of CT scanners. Water is 0, and dense bone is several hundred or more.

**How does the flood simulation work?** The valley is a grid of one-metre cells. Each cell knows its ground height and water depth. Water flows from a higher level to a lower one, slowed by friction. This is a simplified form of the shallow-water equations (Bates and others, 2010), used for flood maps. We check that no water is lost.

**Is the flood simulation done on the graphics card?** No. The water model runs on the CPU and takes about 2 milliseconds. The graphics card builds the mesh of the water, which is the heavy part.

**Can it predict a real flood?** No. The valley is invented and the model is not calibrated. It also cannot show splashes, because each cell has only one water depth.

**Which parts did a test show to be wrong?** Test 10. A very dense chunk crashed GPU + readback mode, because the needed size was not passed on. We fixed that and ran the test again.

**Is the project dependent on the internet?** No. After it is installed, it runs completely on the computer.
