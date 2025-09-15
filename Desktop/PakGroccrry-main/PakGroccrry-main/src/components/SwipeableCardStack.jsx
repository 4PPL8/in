import { useState, useEffect } from 'react';
import { motion, useAnimation, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const SwipeableCardStack = ({ products, maxCards = 5 }) => {
  // Visible stack of cards and sequencing state
  const [stack, setStack] = useState(() => products.slice(0, maxCards));
  const [nextIndex, setNextIndex] = useState(maxCards);

  // Animation direction control
  // lastDirection controls how the next card enters (opposite of the exit of previous)
  // nextIsLTR toggles desired exit direction on each click
  const [lastDirection, setLastDirection] = useState('right'); // 'right' or 'left'
  const [nextIsLTR, setNextIsLTR] = useState(true);
  const [direction, setDirection] = useState(null); // used by AnimatePresence exit

  // Controls for the top card animation
  const controls = useAnimation();

  // Keep stack in sync when products or maxCards change
  useEffect(() => {
    setStack(products.slice(0, maxCards));
    setNextIndex(maxCards);
  }, [products, maxCards]);

  // Simple layer offset for the stack below the top card
  const calculateCardOffset = (index) => {
    if (index === 0) return 0;
    return index * 10;
  };

  // Rotate the stack by removing the top card and pushing the next product
  const removeCard = (dir) => {
    setDirection(dir);
    setStack((prev) => {
      const newStack = [...prev];
      newStack.shift();

      if (products.length > 0) {
        const productToAdd = products[nextIndex % products.length];
        // Preload the next image
        if (productToAdd?.image) {
          const img = new Image();
          img.src = productToAdd.image;
        }
        newStack.push(productToAdd);
        setNextIndex((i) => (i + 1) % products.length);
      }

      return newStack;
    });
  };

  // Handle Next click with alternating directions
  const handleNext = async () => {
    if (!stack.length) return;

    const exitDir = nextIsLTR ? 'right' : 'left';
    setDirection(exitDir);

    await controls.start({
      x: exitDir === 'right' ? 500 : -500,
      opacity: 0,
      transition: { duration: 0.35, ease: [0.32, 0.72, 0, 1] }
    });

    removeCard(exitDir);
    setLastDirection(exitDir);
    setNextIsLTR((v) => !v);

    // Reset top card motion values for the new top card
    controls.set({ x: 0, opacity: 1 });
  };

  return (
    <div className="w-full flex flex-col items-center justify-center overflow-visible px-4">
      {stack.length === 0 ? (
        <div className="text-center p-6 bg-white rounded-xl shadow-md">
          <h3 className="text-xl font-semibold text-gray-800 mb-2">No more products!</h3>
          <p className="text-gray-600 mb-4">You've gone through all our featured items.</p>
          <Link 
            to="/products" 
            className="bg-gradient-to-r from-neon-accent to-green-400 text-black px-6 py-3 rounded-full text-base font-bold hover:shadow-lg transition-all duration-300 inline-block"
          >
            Browse All Products
          </Link>
        </div>
      ) : (
        <>
          {/* Stack of cards */}
          <div className="relative w-full max-w-sm mx-auto h-[420px] sm:h-[480px] md:h-[520px]">
            <AnimatePresence mode="popLayout">
              {stack.map((product, index) => (
                <motion.div
                  key={product?.id || index}
                  className="absolute top-0 left-0 right-0 w-full max-w-sm mx-auto"
                  layout
                  style={{
                    zIndex: stack.length - index,
                    y: calculateCardOffset(index),
                    scale: 1 - index * 0.05,
                    opacity: index === 0 ? 1 : Math.max(0.3, 0.95 - index * 0.08),
                    boxShadow: index === 0 
                      ? '0 12px 30px rgba(0, 0, 0, 0.18)' 
                      : '0 6px 18px rgba(0, 0, 0, 0.12)'
                  }}
                  initial={index === 0 ? { x: lastDirection === 'right' ? -120 : 120, opacity: 0.001, filter: 'blur(6px)' } : undefined}
                  animate={index === 0 ? controls : undefined}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 36,
                    mass: 0.65
                  }}
                  exit={{
                    x: direction === 'right' ? 500 : -500,
                    opacity: 0,
                    filter: 'blur(4px)',
                    transition: { duration: 0.32, ease: [0.32, 0.72, 0, 1] }
                  }}
                >
                  <div 
                    className="bg-white rounded-xl overflow-hidden h-[360px] sm:h-[410px] md:h-[460px] flex flex-col shadow-lg transition-all duration-300"
                  >
                    <div className="relative h-44 sm:h-52 md:h-60 overflow-hidden">
                      <img 
                        src={product.image} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                        loading={index < 2 ? 'eager' : 'lazy'}
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/product-images/placeholder.svg';
                        }}
                      />
                      <div className="absolute top-3 right-3 bg-white/90 px-2 py-1 rounded-full text-sm font-semibold text-neon-accent">
                        PKR {product.price.toLocaleString()}
                      </div>
                    </div>
                    
                    <div className="p-5 flex-grow flex flex-col">
                      <h3 className="text-xl font-bold text-gray-800 mb-2 line-clamp-2">{product.name}</h3>
                      <p className="text-sm text-gray-500 mb-2">{product.brand}</p>
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">{product.description}</p>
                      
                      <div className="mt-auto flex justify-between items-center">
                        <span className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">
                          {product.category}
                        </span>
                        
                        <Link 
                          to={`/product/${product.id}`}
                          className="text-neon-accent font-semibold hover:underline"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Next button */}
          <div className="mt-4 sm:mt-6">
            <motion.button
              onClick={handleNext}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-gray-900 to-black text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:from-neon-accent hover:to-green-400 hover:text-black transition-all duration-300 shadow-md hover:shadow-lg"
            >
              Next
            </motion.button>
          </div>
        </>
      )}
    </div>
  );
};

export default SwipeableCardStack;
