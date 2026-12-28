# Speaking script: project review

One part per slide, in simple words. The same text is in the speaker notes of the PowerPoint file.

At a calm speed (about 130 words a minute) the talk takes about 12 minutes: Shehzan 6, Abdul Waris 6. The live demo is extra.

## 1. Title slide

**Shehzan:** Good morning respected examiners. I am Shehzan and this is my teammate Abdul Waris. Our project is GPU-accelerated greedy meshing for real-time voxel rendering on the web. In simple words: we show and edit 3D worlds made of tiny blocks, inside a normal web browser, without the picture freezing. Our guide is Mr. Sarfraz Mirzanaik.

## 2. Introduction and problem statement

**Shehzan:** A voxel is a small cube, like a pixel but in 3D. Games such as Minecraft use them, and medical scanners also store their results as voxels. A graphics card cannot draw voxels directly. It needs flat surfaces, so the program must first convert blocks into a mesh. Normally the main processor, the CPU, does this one step at a time. Each time you break a block it has to do it again, and the screen freezes for about a tenth of a second. Our idea is to let the graphics card do this work itself.

## 3. Literature survey (1/2)

**Abdul Waris:** We studied work on fast voxel rendering. These five papers are about using the graphics card for voxels and meshes. They are fast, but three of them draw by ray casting and do not produce a mesh at all, and others are written in CUDA, which only runs on NVIDIA cards and not in a web page.

## 4. Literature survey (2/2)

**Abdul Waris:** These five are closer to the web. FusionRender and RenderCore make drawing faster in a browser, but the mesh itself is still made by the CPU. The last one, greedy meshing, is the classic method. It joins neighbouring faces into big rectangles so there is less to draw. That is the method we moved to the graphics card.

## 5. Research gaps addressed

**Abdul Waris:** From the survey we chose four gaps. The CPU does all the work. Large data is sent back and forth. Browsers rarely use the graphics card for anything except drawing. And live edits make big worlds stutter. Under each gap you can see our answer and the measured result.

## 6. Objectives — all five achieved

**Abdul Waris:** We set five objectives. Do the meshing fully on the graphics card. Send only the small amount of data that changed. Draw directly from graphics memory. Keep the picture smooth during edits. And measure everything against the CPU fairly. All five are achieved, and the right side shows the proof.

## 7. Methodology

**Shehzan:** We worked in five steps. First we stored the voxels in a compact form, one bit per block. Then we moved greedy meshing to the graphics card. Then we removed the copy back to the CPU. Then we added live editing. Finally we added bigger worlds and benchmarks. After every step we checked that the new mesh was exactly the same as the CPU mesh.

## 8. Final system architecture

**Shehzan:** This is the complete system. The user clicks on the screen, the voxel data is changed, and the controller decides which method rebuilds the mesh: the CPU, the graphics card with a copy back, or the graphics card directly. The important point is that the mesh maker and the drawing library share one graphics device, so nothing has to be copied between them.

## 9. GPU pipeline: three compute passes

**Shehzan:** The graphics card works in three passes. The first pass marks every face that can be seen. The second pass joins neighbouring faces into large rectangles. The third pass counts the result and checks that it fits in memory. The second pass takes nearly all the time, so that is where we improved.

## 10. Bit-run merge: 32 cells at a time

**Abdul Waris:** This is our main improvement. The old way checked faces one by one. But a row of faces is stored as bits, zeros and ones, in a 32-bit number. So we can find a whole run of ones with a single instruction. The answer is exactly the same, but this step is 2.8 times faster on our desktop card and 2.3 times faster on a laptop.

## 11. Multi-chunk worlds without seams

**Abdul Waris:** A big world is divided into chunks of 96 by 96 by 96 blocks. If each chunk is built alone, hidden walls appear where two chunks touch. So every chunk also looks at the edge of its neighbours. When you edit near a border, the neighbour is rebuilt as well.

## 12. Implementation

**Shehzan:** We used JavaScript and React for the page, Three.js for drawing, WebGPU to reach the graphics card, and WGSL, which is the language for programs that run on it. The table shows our main source files, so we can open any of them if you want to see the code.

## 13. The application

**Shehzan:** This is the running application, here with the castle. On the left we choose the method, the scene and the world size. Below are the tools for editing and the benchmarks. At the top right you can always see how long each frame takes.

## 14. Live terrain editing in zero-copy mode

**Shehzan:** Here is live editing. The outline shows where the explosion will be. After a click the crater appears at once, and only the changed data is sent to the graphics card.

## 15. Application 1: medical imaging

**Abdul Waris:** This is a real CT scan of a whole body from the US National Library of Medicine, made for research and teaching. We keep only the bone. With a slider we can show all bone, or only the hardest bone, and we can cut into the skull to look inside. Every step rebuilds the full skeleton. The CPU needs about one second, the graphics card 37 milliseconds. Please note this is for visualisation, not for diagnosis.

## 16. Application 2: destructible game world

**Abdul Waris:** The second use is games. This castle is hollow, with rooms and floors, and every part of it can be destroyed. With the CPU, one explosion froze the picture for up to 183 milliseconds. With the graphics card the picture stayed completely smooth. There is no physics yet, so loose parts stay in the air.

## 17. Application 3: flood simulation

**Abdul Waris:** The third use is engineering. This is a valley with a dam and a village. When we break the dam, the water runs out and floods the village. The water is calculated with a simplified form of the equations used for flood maps, and one block is one metre. The water shape changes all the time, so its mesh must be rebuilt again and again. The graphics card needs about 10 milliseconds for that, and the CPU needs 330. This is a demonstration, not a prediction for a real place.

## 18. System test cases (1/2)

**Shehzan:** These are our system test cases. For each one we wrote what should happen and what really happened. We ran all of them on the working application. For example, all three methods give exactly 50,112 rectangles, and without WebGPU the program still works in CPU mode. Test ten failed at first in one mode. We found the mistake, fixed it and tested again, and now it passes.

## 19. System test cases (2/2)

**Shehzan:** The second half covers harder cases: a hidden browser tab, a long benchmark, and the three new scenes. In the flood test we check that no water is lost.

## 20. Unit tests: the GPU mesh equals the CPU mesh

**Abdul Waris:** Besides the system tests we have 21 automatic tests. The mesh tests compare every single rectangle, not only the total number. The picture on the right is a check inside the application, which runs the real graphics card program and compares it with the CPU.

## 21. Defects found by testing

**Abdul Waris:** Testing found real problems. The largest world crashed because old meshes were never released, and memory grew to 6.5 gigabytes. After two fixes it stays near 610 megabytes. The second is the buffer problem from test ten. The third was an edit that changed nothing and blocked later updates. All three are fixed.

## 22. Result: full-chunk meshing (final code)

**Shehzan:** Now the results. To rebuild one complete chunk the CPU needs about 119 milliseconds and our direct method needs 3.5. That is 34 times faster. The version that copies the mesh back spends 8.5 milliseconds on copying alone, which is more than our whole direct method.

## 23. Result: smooth frames under edits

**Shehzan:** We then made 40 explosions and watched the slowest frame. A smooth picture needs a new frame every 16.7 milliseconds. The CPU version froze for up to 117 and stuttered on 39 of the 40 explosions. Both graphics card versions never missed a frame.

## 24. Result: what each edit costs

**Shehzan:** For each explosion the CPU version has to send nearly 4 megabytes to the graphics card. Ours sends only about 35 kilobytes, because it sends just the voxels that changed. To be fair, the version with a copy back is also smooth, but it is slower and moves far more data.

## 25. Result: scaling from 1 to 16 chunks

**Abdul Waris:** What happens in bigger worlds? With 16 chunks the CPU needs almost 2 seconds for the first build and we need 62 milliseconds. While editing, the CPU freezes for half a second and ours stays smooth.

## 26. Comparison with existing systems

**Abdul Waris:** This table compares our work with the systems from the survey. We did not run those systems ourselves, we compared their published descriptions. Among them, ours is the only one that rebuilds a mesh on the graphics card after an edit, inside a browser, without copying it back.

## 27. Novelty and relevance

**Shehzan:** What is new in our work is the combination: bit-run merging, drawing without a copy, and chunks that know their neighbours, all inside a web page. This is useful because nothing has to be installed. A student can open an anatomy model, and a game or a mapping tool can run on an ordinary computer.

## 28. Individual contributions

**Shehzan:** This slide shows who did what. I will explain my part first. Then Abdul Waris will explain his part.

## 29. Limitations and future enhancements

**Abdul Waris:** We also want to be honest about the limits. Each slice is still handled by one worker, and we measured on one desktop computer. In future we want to split the busy slices, add colours and materials, and test on more devices, including phones.

## 30. Conclusion

**Abdul Waris:** To conclude: the graphics card can do the whole meshing job, with exactly the same result as the CPU, 34 times faster, and without stutter. So worlds that can be edited and destroyed are practical in an ordinary web page.

## 31. References

**Abdul Waris:** These are the main references. The complete list is in our report.

## 32. Thank you

**Shehzan:** Thank you for listening. We would now like to show the live demonstration, and we are happy to answer your questions.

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
