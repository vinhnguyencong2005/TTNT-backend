// Judge0 CE Language IDs
const JUDGE0_LANGUAGE_MAP = {
  cpp: 54,        // C++ (GCC 9.2.0)
  python: 71,     // Python (3.8.1)
  java: 62,       // Java (OpenJDK 13.0.1)
  javascript: 63, // JavaScript (Node.js 12.14.0)
  c: 50           // C (GCC 9.2.0)
};

// Piston Language Names (Fallback)
const PISTON_LANGUAGE_MAP = {
  cpp: 'cpp',
  python: 'python3',
  java: 'java',
  javascript: 'javascript',
  c: 'c'
};

const JUDGE0_BASE_URL = process.env.JUDGE0_API_URL || 'https://ce.judge0.com';

/**
 * Execute single code snippet via Judge0 API (with Piston fallback)
 */
async function executeSubmission({ source_code, language = 'cpp', stdin = '', expected_output = '' }) {
  const langKey = (language || 'cpp').toLowerCase();
  const languageId = JUDGE0_LANGUAGE_MAP[langKey] || 54;

  try {
    // 1. Try Judge0 API using native fetch
    const response = await fetch(`${JUDGE0_BASE_URL}/submissions?wait=true&fields=stdout,stderr,status,time,memory,compile_output`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source_code: source_code || '',
        language_id: languageId,
        stdin: stdin || '',
        expected_output: expected_output || undefined
      })
    });

    if (!response.ok) {
      throw new Error(`Judge0 HTTP status ${response.status}`);
    }

    const data = await response.json();
    const statusObj = data.status || {};
    const stdout = (data.stdout || '').trim();
    const stderr = (data.stderr || data.compile_output || '').trim();
    const isAccepted = statusObj.id === 3 || (expected_output && stdout === expected_output.trim());

    return {
      success: true,
      engine: 'Judge0',
      stdout,
      stderr,
      compile_output: data.compile_output || '',
      time: data.time || '0.00',
      memory: data.memory || 0,
      status: statusObj.description || (isAccepted ? 'Accepted' : 'Wrong Answer'),
      status_id: statusObj.id || (isAccepted ? 3 : 4),
      passed: isAccepted
    };
  } catch (judge0Err) {
    console.warn('Judge0 API call failed/timed out, attempting Piston fallback:', judge0Err.message);

    // 2. Fallback to Piston API
    try {
      const pistonLang = PISTON_LANGUAGE_MAP[langKey] || 'cpp';
      const pistonRes = await fetch('https://emkc.org/api/v2/piston/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: pistonLang,
          version: '*',
          files: [{ content: source_code || '' }],
          stdin: stdin || ''
        })
      });

      if (!pistonRes.ok) {
        throw new Error(`Piston HTTP status ${pistonRes.status}`);
      }

      const pistonData = await pistonRes.json();
      const runData = pistonData?.run || {};
      const stdout = (runData.output || runData.stdout || '').trim();
      const stderr = (runData.stderr || '').trim();
      const isAccepted = expected_output ? stdout === expected_output.trim() : !stderr;

      return {
        success: true,
        engine: 'Piston (Fallback)',
        stdout,
        stderr,
        compile_output: stderr,
        time: '0.05',
        memory: 1024,
        status: isAccepted ? 'Accepted' : (stderr ? 'Execution Error' : 'Wrong Answer'),
        status_id: isAccepted ? 3 : 4,
        passed: isAccepted
      };
    } catch (pistonErr) {
      console.error('Both Judge0 and Piston API calls failed:', pistonErr.message);
      return {
        success: false,
        engine: 'None',
        stdout: '',
        stderr: 'Không thể kết nối đến máy chủ thực thi code. Vui lòng thử lại sau!',
        compile_output: '',
        status: 'Server Error',
        status_id: 13,
        passed: false
      };
    }
  }
}

/**
 * Execute code against multiple test cases
 */
async function executeBatchTestCases({ source_code, language = 'cpp', test_cases = [] }) {
  if (!test_cases || test_cases.length === 0) {
    // If no test cases provided, run single execution
    const singleResult = await executeSubmission({ source_code, language });
    return {
      total: 1,
      passedCount: singleResult.passed ? 1 : 0,
      passRate: singleResult.passed ? 100 : 0,
      results: [singleResult]
    };
  }

  const results = [];
  let passedCount = 0;

  for (const tc of test_cases) {
    const res = await executeSubmission({
      source_code,
      language,
      stdin: tc.input || tc.stdin || '',
      expected_output: tc.expected_output || tc.output || ''
    });

    if (res.passed) passedCount++;
    results.push({
      input: tc.input || tc.stdin || '',
      expected_output: tc.expected_output || tc.output || '',
      is_hidden: tc.is_hidden || false,
      ...res
    });
  }

  const total = test_cases.length;
  const passRate = total > 0 ? Math.round((passedCount / total) * 100) : 0;

  return {
    total,
    passedCount,
    passRate,
    results
  };
}

module.exports = {
  executeSubmission,
  executeBatchTestCases,
  JUDGE0_LANGUAGE_MAP
};
