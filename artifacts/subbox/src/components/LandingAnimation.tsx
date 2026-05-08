import { motion, useAnimation } from "framer-motion";
import { useEffect, useState } from "react";
import { Package, Gift, Star, Sparkles, Heart, Truck, User } from "lucide-react";

export function LandingAnimation({ onComplete }: { onComplete: () => void }) {
  const truckControls = useAnimation();
  const personControls = useAnimation();
  const boxControls = useAnimation();
  const flapControls = useAnimation();
  const itemsControls = useAnimation();
  const cameraControls = useAnimation();
  const buttonsControls = useAnimation();
  const logoControls = useAnimation();
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const run = async () => {
      // Setup initial states
      boxControls.set({ opacity: 0 });
      buttonsControls.set({ opacity: 0 });
      logoControls.set({ opacity: 0 });
      personControls.set({ opacity: 0, y: 0 });
      truckControls.set({ x: "60vw", y: "0vh", rotateY: 180 }); // start facing left

      // 1. Truck enters from right
      await truckControls.start({
        x: "15vw",
        y: "0vh",
        transition: { duration: 1.0, ease: "easeOut" }
      });
      if (!isMounted) return;

      // 2. Person pops up from truck
      await personControls.start({
        y: -50,
        opacity: 1,
        transition: { duration: 0.4, type: "spring" }
      });

      // 3. Unload box (Box appears at truck, moves to center)
      boxControls.set({ x: "15vw", y: "-5vh", scale: 0.5, opacity: 1 });
      await boxControls.start({
        x: "0vw",
        y: "5vh",
        scale: 1,
        transition: { duration: 0.6, ease: "backOut" }
      });

      // 4. Person goes down, truck drives away right
      personControls.start({ y: 0, opacity: 0, transition: { duration: 0.3 } });
      await truckControls.start({
        x: "60vw",
        rotateY: 0, // flip to face right while leaving
        transition: { duration: 0.8, ease: "easeIn" }
      });
      if (!isMounted) return;

      // 5. Truck pops up top right, facing left
      truckControls.set({ x: "45vw", y: "-40vh", scale: 0.8, rotateY: 180 });
      
      // 6. Truck moves left, dropping buttons
      truckControls.start({
        x: "-45vw",
        transition: { duration: 1.5, ease: "linear" }
      });

      // Box vibrates while truck is moving
      boxControls.start({
        rotateZ: [0, -5, 5, -5, 5, -5, 5, -5, 5, -5, 5, 0],
        transition: { duration: 1.5, ease: "linear" }
      });

      // Wait slightly so truck is in the top right corner
      await new Promise(r => setTimeout(r, 200));
      if (!isMounted) return;
      
      // Drop buttons at top right
      buttonsControls.start({
        opacity: 1,
        y: [-50, 0],
        scale: [0.8, 1],
        transition: { duration: 0.5, type: "spring" }
      });

      // Wait for truck to reach top left
      await new Promise(r => setTimeout(r, 1400));
      if (!isMounted) return;

      // 7. Converts to logo
      truckControls.start({ opacity: 0, transition: { duration: 0.2 } });
      await logoControls.start({
        opacity: 1,
        scale: [0.5, 1],
        transition: { duration: 0.5, type: "spring" }
      });

      // 8. Box explosion
      await flapControls.start({
        rotateX: -110,
        transition: { duration: 0.5, ease: "easeOut" }
      });

      await cameraControls.start({
        rotateX: 60,
        scale: 1.2,
        y: 40,
        transition: { duration: 0.8, ease: "easeInOut" }
      });

      itemsControls.start(i => ({
        opacity: [0, 1, 1, 0],
        y: [0, -400 - Math.random() * 300, 1000],
        x: [0, (Math.random() - 0.5) * 800, (Math.random() - 0.5) * 1200],
        z: [0, (Math.random() - 0.5) * 600, (Math.random() - 0.5) * 600],
        rotateX: [0, Math.random() * 720],
        rotateY: [0, Math.random() * 720],
        scale: [0, Math.random() * 2 + 1, 0.5],
        transition: { duration: 3, times: [0, 0.15, 0.5, 1], ease: "easeInOut" }
      }));

      await new Promise(r => setTimeout(r, 1400));
      if (!isMounted) return;

      // 9. Box returns to normal & login pop up
      cameraControls.start({
        rotateX: 0,
        scale: 1,
        y: 0,
        transition: { duration: 0.8, ease: "easeInOut" }
      });
      await flapControls.start({
        rotateX: 0,
        transition: { duration: 0.6, ease: "easeInOut" }
      });

      // Slide down box and buttons
      buttonsControls.start({ opacity: 0, y: "10vh", transition: { duration: 0.5 } });
      await boxControls.start({
        y: "100vh",
        opacity: 0,
        rotateZ: 10,
        transition: { duration: 0.7, ease: "anticipate" }
      });

      if (!isMounted) return;
      setIsVisible(false);
      onComplete();
    };

    run();
    return () => { isMounted = false; };
  }, [boxControls, buttonsControls, cameraControls, flapControls, itemsControls, logoControls, onComplete, personControls, truckControls]);

  if (!isVisible) return null;

  const items = [
    Package, Gift, Star, Sparkles, Heart, 
    Package, Gift, Star, Sparkles, Heart, 
    Package, Gift, Star, Sparkles, Heart,
    Package, Gift, Star, Sparkles, Heart
  ];

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-hidden" style={{ perspective: '1200px' }}>
      
      {/* Top Left Logo (Animated) */}
      <motion.div initial={{ opacity: 0 }} animate={logoControls} className="absolute top-6 left-6 flex items-center gap-3 z-50">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
          <Package size={24} className="text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-serif font-bold text-primary italic leading-none">PersonaBox</h1>
        </div>
      </motion.div>

      {/* Truck and Person */}
      <motion.div initial={{ x: "60vw", y: "0vh", rotateY: 180 }} animate={truckControls} className="absolute top-1/2 left-1/2 -ml-12 -mt-12 z-40 flex flex-col items-center">
        <motion.div initial={{ opacity: 0, y: 0 }} animate={personControls} className="absolute -top-6 z-30">
          <User size={48} className="text-primary bg-primary/10 rounded-full p-2 backdrop-blur-sm shadow-sm" />
        </motion.div>
        <Truck size={96} className="text-primary z-40 drop-shadow-xl" />
      </motion.div>

      {/* Dropped Buttons */}
      <motion.div initial={{ opacity: 0 }} animate={buttonsControls} className="absolute top-6 right-6 flex gap-4 z-40">
        <div className="px-6 py-2 bg-primary text-primary-foreground rounded-md shadow-lg font-medium">Sign In</div>
        <div className="px-6 py-2 bg-secondary text-secondary-foreground rounded-md shadow-lg font-medium border border-border">Sign Up</div>
      </motion.div>

      {/* 3D Box Container */}
      <motion.div initial={{ opacity: 0 }} animate={boxControls} className="z-30 absolute top-1/2 left-1/2 -ml-24 -mt-24 w-48 h-48">
        <motion.div animate={cameraControls} style={{ transformStyle: 'preserve-3d' }} className="relative w-full h-full">
          
          {/* Exploding Items */}
          {items.map((Icon, i) => (
            <motion.div
              key={i}
              custom={i}
              animate={itemsControls}
              className="absolute left-1/2 top-1/2 -ml-6 -mt-6 text-primary flex items-center justify-center bg-background/50 backdrop-blur-md p-2 rounded-2xl shadow-xl border border-primary/20"
              style={{ 
                width: '48px', height: '48px',
                transformStyle: 'preserve-3d',
                opacity: 0,
              }}
            >
              <Icon size={28} className="drop-shadow-md text-primary" />
            </motion.div>
          ))}

          {/* 3D Box */}
          <div style={{ transformStyle: 'preserve-3d', transform: 'rotateX(20deg) rotateY(-25deg)' }} className="w-full h-full relative">
            {/* Back */}
            <div className="absolute inset-0 bg-primary/95 border border-primary shadow-inner" style={{ transform: 'rotateY(180deg) translateZ(96px)' }} />
            {/* Left */}
            <div className="absolute inset-0 bg-primary/80 border border-primary shadow-inner" style={{ transform: 'rotateY(-90deg) translateZ(96px)' }} />
            {/* Right */}
            <div className="absolute inset-0 bg-primary/80 border border-primary shadow-inner" style={{ transform: 'rotateY(90deg) translateZ(96px)' }} />
            {/* Bottom */}
            <div className="absolute inset-0 bg-primary/90 border border-primary shadow-inner" style={{ transform: 'rotateX(-90deg) translateZ(96px)' }} />
            
            {/* Front */}
            <div className="absolute inset-0 bg-primary border border-primary flex items-center justify-center shadow-2xl" style={{ transform: 'translateZ(96px)' }}>
               <span className="text-primary-foreground font-serif text-2xl font-bold italic drop-shadow-md">PersonaBox</span>
            </div>

            {/* Top Flap */}
            <div className="absolute inset-0" style={{ transform: 'rotateX(90deg) translateZ(96px)', transformStyle: 'preserve-3d' }}>
              <motion.div 
                animate={flapControls}
                className="w-full h-full bg-primary/90 border border-primary flex items-center justify-center origin-top shadow-lg"
              >
                <Package className="text-primary-foreground/40" size={64} />
              </motion.div>
            </div>
          </div>

        </motion.div>
      </motion.div>
    </div>
  );
}
