// Test script to measure receipt page performance improvements
// Run this in browser console on the receipt page

console.log('🧪 Receipt Page Performance Test');

// Test 1: Measure page load time
const startTime = performance.now();

// Test 2: Count API calls
let apiCallCount = 0;
const originalFetch = window.fetch;
window.fetch = function(...args) {
  apiCallCount++;
  console.log(`📡 API Call ${apiCallCount}:`, args[0]);
  return originalFetch.apply(this, args);
};

// Test 3: Monitor for completion
window.addEventListener('load', () => {
  const loadTime = performance.now() - startTime;
  
  console.log('📊 Performance Results:');
  console.log(`⏱️  Page Load Time: ${loadTime.toFixed(2)}ms`);
  console.log(`📡 Total API Calls: ${apiCallCount}`);
  
  // Performance assessment
  if (loadTime < 2000) {
    console.log('✅ Load time is excellent (< 2s)');
  } else if (loadTime < 3000) {
    console.log('⚠️  Load time is acceptable (2-3s)');
  } else {
    console.log('❌ Load time is too slow (> 3s)');
  }
  
  if (apiCallCount <= 2) {
    console.log('✅ API calls are optimized (≤ 2 calls)');
  } else {
    console.log('❌ Too many API calls detected');
  }
});

// Test 4: Check for React re-renders
let renderCount = 0;
const originalRender = ReactDOM.render;
if (window.ReactDOM) {
  ReactDOM.render = function(...args) {
    renderCount++;
    console.log(`🔄 React Render ${renderCount}`);
    return originalRender.apply(this, args);
  };
}

console.log('🔍 Monitoring started... Refresh the page to see results'); 