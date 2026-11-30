const app = require('./server');
const http = require('http');

const server = app.listen(0, async () => {
  const port = server.address().port;

  function get(path, headers = {}) {
    return new Promise((resolve, reject) => {
      http.get({
        hostname: '127.0.0.1',
        port: port,
        path: path,
        headers: headers
      }, (res) => {
        let body = '';
        res.on('data', d => body += d);
        res.on('end', () => resolve({
          status: res.statusCode,
          headers: res.headers,
          body: body
        }));
      }).on('error', reject);
    });
  }

  let passed = 0;
  let failed = 0;

  function test(name, condition, extraInfo = '') {
    if (condition) {
      console.log('✓ PASS:', name);
      passed++;
    } else {
      console.error('✗ FAIL:', name, extraInfo);
      failed++;
    }
  }

  console.log('\n======================================================');
  console.log('THE NIGHT REGISTRY — OFFICIAL COMPETITION TEST SUITE');
  console.log('======================================================\n');

  try {
    // -----------------------------------------------------------------
    // 1. ROUTING & HTTP STATUS VERIFICATION
    // -----------------------------------------------------------------
    console.log('--- 1. HTTP Routing Tests ---');
    
    // Homepage
    let rHome = await get('/');
    test('Homepage / returns HTTP 200', rHome.status === 200, `Got ${rHome.status}`);
    test('Homepage contains brand title', rHome.body.includes('The Night Registry'));
    test('Homepage contains "Department of Misplaced Addresses"', rHome.body.includes('Department of Misplaced Addresses'));
    test('Homepage has judge-entered address intake', rHome.body.includes('address-intake') && rHome.body.includes('Inspect a Misplaced Address') && rHome.body.includes('Enter the Archive'));
    test('Homepage contains View Device Previews link', rHome.body.includes('/preview') && rHome.body.includes('View Device Previews'));
    test('Homepage has NO fake statistics or preloaded sample docket', !rHome.body.includes('7,421') && !rHome.body.includes('2,847') && !rHome.body.includes('/forgotten-room'));

    // Judge Preview Studio
    let rPrev = await get('/preview');
    test('Judge Preview Studio /preview returns HTTP 200', rPrev.status === 200, `Got ${rPrev.status}`);
    test('Preview Studio contains title', rPrev.body.includes('Judge Preview Studio'));
    test('Preview Studio contains experience switcher', rPrev.body.includes('404 Experience') && rPrev.body.includes('Homepage'));
    test('Preview Studio contains device switcher', rPrev.body.includes('Desktop') && rPrev.body.includes('Laptop') && rPrev.body.includes('iPhone'));
    test('Preview Studio contains iPhone frame structure', rPrev.body.includes('iphone-island') && rPrev.body.includes('iphone-indicator'));
    test('Preview Studio lets judges supply their own missing path', rPrev.body.includes('preview-path-input') && rPrev.body.includes('preview-path-form') && !rPrev.body.includes('missing-address-demo'));
    test('Preview Studio contains Reload and Open Full Page actions', rPrev.body.includes('Reload') && rPrev.body.includes('Open Full Page'));

    // 404 Preview Route (Mandatory: Must be genuine 404!)
    // Judge-provided address route (there is no hardcoded sample demo)
    let rJudgePath = await get('/judge-provided-record-check');
    test('Judge-provided missing path returns genuine HTTP 404', rJudgePath.status === 404, `Got ${rJudgePath.status}`);
    test('Judge-provided missing path is displayed', rJudgePath.body.includes('/judge-provided-record-check'));

    // Shallow missing routes
    let rShallow = await get('/misplaced-address-test');
    test('Shallow missing route returns HTTP 404', rShallow.status === 404, `Got ${rShallow.status}`);
    test('Shallow missing route displays path', rShallow.body.includes('/misplaced-address-test'));

    // Nested missing routes
    let rNested = await get('/archive/sector-17/missing-entry');
    test('Nested missing route /archive/sector-17/missing-entry returns HTTP 404', rNested.status === 404, `Got ${rNested.status}`);
    test('Nested route displays full path', rNested.body.includes('/archive/sector-17/missing-entry'));

    // Static Assets
    let rFavicon = await get('/favicon.svg');
    test('Favicon /favicon.svg returns HTTP 200', rFavicon.status === 200);

    let rAudioController = await get('/js/audio-controller.js');
    test('Audio Controller /js/audio-controller.js returns HTTP 200', rAudioController.status === 200);

    let rStampWav = await get('/audio/stamp-impact.wav');
    test('Audio asset /audio/stamp-impact.wav returns HTTP 200', rStampWav.status === 200);

    let rOpenWav = await get('/audio/paper-open.wav');
    test('Audio asset /audio/paper-open.wav returns HTTP 200', rOpenWav.status === 200);

    let rCloseWav = await get('/audio/paper-close.wav');
    test('Audio asset /audio/paper-close.wav returns HTTP 200', rCloseWav.status === 200);

    let rSweepWav = await get('/audio/light-sweep.wav');
    test('Light sweep audio asset returns HTTP 200', rSweepWav.status === 200);

    // -----------------------------------------------------------------
    // 2. SECURITY & CSP TESTS
    // -----------------------------------------------------------------
    console.log('\n--- 2. Security & Sanitization Tests ---');

    // Query string stripping
    let rQuery = await get('/test-doc?api_key=SECRET999&user=alice');
    test('Query string route returns HTTP 404', rQuery.status === 404);
    test('Path is displayed', rQuery.body.includes('/test-doc'));
    test('Sensitive query parameters are NOT displayed', !rQuery.body.includes('SECRET999') && !rQuery.body.includes('user=alice'));

    // HTML / XSS sanitization
    let rXss = await get('/%3Cscript%3Ealert(%22hacked%22)%3C/script%3E');
    test('XSS script tag is escaped safely', !rXss.body.includes('<script>alert'));

    // CSP and Frameguard Headers
    test('CSP allows same-origin iframe embedding', rHome.headers['content-security-policy']?.includes("frame-src 'self'"));
    test('CSP allows audio sources', rHome.headers['content-security-policy']?.includes("audio-src 'self'"));
    test('X-Frame-Options allows same-origin embedding', rHome.headers['x-frame-options'] === 'SAMEORIGIN');

    // -----------------------------------------------------------------
    // 3. 404 EXPERIENCE & INTERACTION COMPONENTS
    // -----------------------------------------------------------------
    console.log('\n--- 3. 404 Experience & Interaction Tests ---');

    let r404 = await get('/lost-vault');
    test('Return Home button prominently visible', r404.body.includes('Return Home') && r404.body.includes('href="/"'));
    test('Logo links to homepage', r404.body.includes('top-bar__logo') && r404.body.includes('href="/"'));
    test('Error 404 notice is visible without interaction and uses clear headline sizing', r404.body.includes('Error 404') && r404.body.includes('clamp(2.05rem'));
    test('Archival card tab and metadata elements present', r404.body.includes('card__tab') && r404.body.includes('file-number'));
    test('READ ME stamp element present', r404.body.includes('read-me-stamp') && r404.body.includes('stamp__face') && r404.body.includes('Read Me'));
    test('Stamp animation sequence defined in CSS', r404.body.includes('stampSequence') && r404.body.includes('paperNudge'));
    test('Stamp delay configured under 2 seconds', r404.body.includes('1550'));
    test('Sound toggle button present and visibly ON by default', r404.body.includes('sound-toggle') && r404.body.includes('Sound: ON') && r404.body.includes('aria-pressed="true"'));
    test('Audio controller persists preference with localStorage', (await get('/js/audio-controller.js')).body.includes('localStorage'));
    test('Sound starts ON by default', r404.body.includes('aria-pressed="true"') && r404.body.includes('Sound: ON'));
    test('Hidden note structure present', r404.body.includes('hidden-note') && r404.body.includes('sealed-note'));
    test('Reseal Record button present', r404.body.includes('close-note') && r404.body.includes('Reseal Record'));

    // -----------------------------------------------------------------
    // 4. ACCESSIBILITY & RESPONSIVENESS
    // -----------------------------------------------------------------
    console.log('\n--- 4. Accessibility & Performance Tests ---');

    test('Skip link present on 404 page', r404.body.includes('skip-link'));
    test('Skip link present on homepage', rHome.body.includes('skip-link'));
    test('ARIA roles and attributes configured', r404.body.includes('role="button"') && r404.body.includes('aria-expanded') && r404.body.includes('aria-controls'));
    test('Keyboard navigation support (tabindex="0", keydown handling)', r404.body.includes('tabindex="0"') && r404.body.includes('Enter'));
    test('Focus-visible styling present', r404.body.includes('focus-visible'));
    test('Reduced motion support implemented', r404.body.includes('prefers-reduced-motion') && r404.body.includes('stamp--no-motion'));
    test('Horizontal overflow prevention (overflow-x: hidden)', r404.body.includes('overflow-x: hidden'));

    // -----------------------------------------------------------------
    // 5. 100 SIMULTANEOUS REQUESTS STRESS TEST
    // -----------------------------------------------------------------
    console.log('\n--- 5. Stress Testing: 100 Concurrent Requests ---');

    const testEndpoints = [
      '/',
      '/preview',
      '/judge-provided-record-check',
      '/misplaced-address-test',
      '/archive/sector-17/missing-entry',
      '/audio/stamp-impact.wav',
      '/audio/paper-open.wav',
      '/js/audio-controller.js',
      '/favicon.svg',
      '/random-path-' + Math.random().toString(36).substring(7)
    ];

    const startTime = Date.now();
    const concurrentRequests = 100;
    const promises = [];

    for (let i = 0; i < concurrentRequests; i++) {
      const endpoint = testEndpoints[i % testEndpoints.length];
      promises.push(get(endpoint));
    }

    const results = await Promise.all(promises);
    const duration = Date.now() - startTime;
    const avgResponseTime = (duration / concurrentRequests).toFixed(2);

    let allSuccessful = true;
    let statusCounts = {};

    results.forEach(res => {
      statusCounts[res.status] = (statusCounts[res.status] || 0) + 1;
      if (res.status !== 200 && res.status !== 404) {
        allSuccessful = false;
      }
    });

    test(`100 concurrent requests completed in ${duration}ms (avg ~${avgResponseTime}ms/req)`, allSuccessful);
    console.log(`   Response status distribution:`, JSON.stringify(statusCounts));

    // -----------------------------------------------------------------
    // SUMMARY
    // -----------------------------------------------------------------
    console.log('\n======================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');

  } catch (err) {
    console.error('Fatal test execution error:', err);
  } finally {
    server.close();
  }
});
