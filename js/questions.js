/* InterviewGym — question bank.
 * Types:
 *   mcq  : { q, options, answer, explain, code? }
 *   code : Python function graded against a reference `solution`, visible `examples`,
 *          random hidden tests from `gen(n, rnd)`, and an empirical `complexity` check.
 *   sql  : SQLite query graded against a reference query on several datasets.
 */
(function () {
  'use strict';

  const CATEGORIES = [
    { id: 'dsa', name: 'DSA · Python', icon: '🧩', color: '#ffc4b0', blurb: 'Arrays to graphs, basic to advanced' },
    { id: 'ml', name: 'Machine Learning', icon: '📈', color: '#b9ead7', blurb: 'Metrics, models, pitfalls' },
    { id: 'ai', name: 'AI & LLMs', icon: '🤖', color: '#cfc4ff', blurb: 'Transformers, RAG, embeddings' },
    { id: 'git', name: 'Git', icon: '🌿', color: '#ffe0a8', blurb: 'Branching, history, recovery' },
    { id: 'docker', name: 'Docker', icon: '🐳', color: '#ade0ff', blurb: 'Images, layers, compose' },
    { id: 'backend', name: 'Backend Dev', icon: '⚙️', color: '#ffcde8', blurb: 'HTTP, APIs, caching, auth' },
    { id: 'cicd', name: 'CI/CD', icon: '🔁', color: '#d4f7c4', blurb: 'Pipelines, releases, rollouts' },
    { id: 'design', name: 'System Design', icon: '🏗️', color: '#fff3b0', blurb: 'Scale, sharding, queues' },
    { id: 'db', name: 'Databases & SQL', icon: '🗄️', color: '#c6e2ff', blurb: 'Indexes, joins, transactions' },
    { id: 'devops', name: 'DevOps', icon: '🛠️', color: '#e8cdff', blurb: 'K8s, IaC, observability, Linux' },
  ];

  const Q = [];
  const counters = {};
  const h = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ex = (input, output, note) =>
    `<div class="ex"><div><span>Input</span><code>${h(input)}</code></div><div><span>Output</span><code>${h(output)}</code></div>${note ? `<div class="ex-note">${note}</div>` : ''}</div>`;

  function M(cat, diff, title, q, options, answer, explain, code) {
    counters[cat] = (counters[cat] || 0) + 1;
    Q.push({
      id: `${cat}-mcq-${counters[cat]}`, type: 'mcq', cat, diff, title, q, options, answer, explain,
      code: code || null, tags: code ? ['Interview', 'Code Output'] : ['Interview'],
    });
  }
  function C(o) { Q.push(Object.assign({ type: 'code', hidden: 25, compare: 'exact' }, o)); }
  function SQL(o) { Q.push(Object.assign({ type: 'sql', cat: 'db', tags: ['Coding Round', 'Interview'] }, o)); }

  /* ============================== DSA — CODING ============================== */

  C({
    id: 'dsa-fizzbuzz', cat: 'dsa', diff: 'Easy', title: 'FizzBuzz', tags: ['Basics', 'Coding Round'], fn: 'fizz_buzz',
    prompt: `<p>Return a list of strings for every number from <code>1</code> to <code>n</code>: <code>"Fizz"</code> for multiples of 3, <code>"Buzz"</code> for multiples of 5, <code>"FizzBuzz"</code> for multiples of both, otherwise the number itself as a string.</p>
${ex('n = 5', '["1", "2", "Fizz", "4", "Buzz"]')}`,
    hints: ['Check the "both" case (divisible by 15) first.'],
    starter: `def fizz_buzz(n: int) -> list[str]:
    # your code here
    pass
`,
    solution: `def fizz_buzz(n):
    out = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            out.append("FizzBuzz")
        elif i % 3 == 0:
            out.append("Fizz")
        elif i % 5 == 0:
            out.append("Buzz")
        else:
            out.append(str(i))
    return out
`,
    gen: `def gen(n, rnd):
    return [n]
`,
    examples: [[5], [15]],
    complexity: { expected: 'O(n)', slope: 1, start: 1024, max: 1 << 17 },
  });

  C({
    id: 'dsa-reverse-words', cat: 'dsa', diff: 'Easy', title: 'Reverse Words in a String', tags: ['Basics', 'Interview'], fn: 'reverse_words',
    prompt: `<p>Given a string <code>s</code>, return the words in reverse order joined by a single space. Strip leading/trailing spaces and collapse multiple spaces between words.</p>
${ex('s = "  the sky   is blue "', '"blue is sky the"')}`,
    hints: ['str.split() with no argument already handles runs of whitespace.'],
    starter: `def reverse_words(s: str) -> str:
    pass
`,
    solution: `def reverse_words(s):
    return " ".join(reversed(s.split()))
`,
    gen: `def gen(n, rnd):
    words = ["sky", "is", "blue", "the", "a", "py", "dsa", "go"]
    parts = []
    for _ in range(n):
        parts.append(rnd.choice(words))
        parts.append(" " * rnd.randint(1, 3))
    return [" " * rnd.randint(0, 2) + "".join(parts)]
`,
    examples: [['  the sky   is blue '], ['hello world'], ['   ']],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-two-sum', cat: 'dsa', diff: 'Easy', title: 'Two Sum', tags: ['LeetCode', 'Interview'], fn: 'twoSum',
    prompt: `<p>Given an array <code>nums</code> and an integer <code>target</code>, return the indices of two <b>different</b> elements that add up to <code>target</code>. Any valid pair is accepted.</p>
${ex('nums = [2,7,11,15], target = 9', '[0, 1]', 'nums[0] + nums[1] == 9')}
<p class="muted">Follow-up: can you beat O(n²)?</p>`,
    hints: ['For each x, you need target − x. What structure answers "have I seen this?" in O(1)?'],
    starter: `from typing import List

class Solution:
    def twoSum(self, nums: List[int], target: int) -> List[int]:
        pass
`,
    solution: `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], i]
            seen[x] = i
        return []
`,
    gen: `def gen(n, rnd):
    n = max(n, 2)
    if n <= 20:
        nums = rnd.sample(range(-30, 30), n)
        i, j = rnd.sample(range(n), 2)
        return [nums, nums[i] + nums[j]]
    # only the last two numbers (both 1 mod 4) can sum to target (2 mod 4)
    nums = [4 * v for v in rnd.sample(range(-10 ** 6, 10 ** 6), n - 2)]
    nums += [4 * rnd.randint(-10 ** 5, 10 ** 5) + 1, 4 * rnd.randint(-10 ** 5, 10 ** 5) + 1]
    return [nums, nums[-1] + nums[-2]]
`,
    check: `def check(args, expected, got):
    nums, target = args
    try:
        i, j = got
    except Exception:
        return False
    return i != j and 0 <= i < len(nums) and 0 <= j < len(nums) and nums[i] + nums[j] == target
`,
    examples: [[[2, 7, 11, 15], 9], [[3, 2, 4], 6], [[3, 3], 6]],
    complexity: { expected: 'O(n)', slope: 1, start: 128, max: 1 << 16 },
  });

  C({
    id: 'dsa-valid-parens', cat: 'dsa', diff: 'Easy', title: 'Valid Parentheses', tags: ['LeetCode', 'Interview'], fn: 'isValid',
    prompt: `<p>Given a string containing only <code>()[]{}</code>, return <code>True</code> if every bracket is closed by the same type, in the correct order.</p>
${ex('s = "()[]{}"', 'True')}${ex('s = "([)]"', 'False')}`,
    hints: ['A stack holds the brackets still waiting to be closed.'],
    starter: `class Solution:
    def isValid(self, s: str) -> bool:
        pass
`,
    solution: `class Solution:
    def isValid(self, s):
        pairs = {")": "(", "]": "[", "}": "{"}
        st = []
        for ch in s:
            if ch in pairs:
                if not st or st[-1] != pairs[ch]:
                    return False
                st.pop()
            else:
                st.append(ch)
        return not st
`,
    gen: `def gen(n, rnd):
    pairs = ["()", "[]", "{}"]
    out = []
    stack = []
    for _ in range(n):
        if stack and rnd.random() < 0.5:
            out.append(stack.pop())
        else:
            p = rnd.choice(pairs)
            out.append(p[0])
            stack.append(p[1])
    out.extend(reversed(stack))
    if n < 50 and out and rnd.random() < 0.35:
        out[rnd.randrange(len(out))] = rnd.choice("([{)]}")
    return ["".join(out)]
`,
    examples: [['()'], ['()[]{}'], ['(]'], ['([)]'], ['{[]}']],
    complexity: { expected: 'O(n)', slope: 1, start: 512, max: 1 << 17 },
  });

  C({
    id: 'dsa-palindrome', cat: 'dsa', diff: 'Easy', title: 'Valid Palindrome', tags: ['Basics', 'Interview'], fn: 'is_palindrome',
    prompt: `<p>Return <code>True</code> if <code>s</code> reads the same forwards and backwards after lower-casing and removing every non-alphanumeric character.</p>
${ex('s = "A man, a plan, a canal: Panama"', 'True')}${ex('s = "race a car"', 'False')}`,
    hints: ['Two pointers from both ends, skipping characters where isalnum() is False.'],
    starter: `def is_palindrome(s: str) -> bool:
    pass
`,
    solution: `def is_palindrome(s):
    t = [c.lower() for c in s if c.isalnum()]
    return t == t[::-1]
`,
    gen: `def gen(n, rnd):
    chars = "abcAB C12,.:"
    half = [rnd.choice(chars) for _ in range(n // 2)]
    s = half + ([rnd.choice(chars)] if n % 2 else []) + half[::-1]
    if n < 50 and s and rnd.random() < 0.4:
        s[rnd.randrange(len(s))] = rnd.choice("xyz")
    return ["".join(s)]
`,
    examples: [['A man, a plan, a canal: Panama'], ['race a car'], [' ']],
    complexity: { expected: 'O(n)', slope: 1, start: 1024, max: 1 << 18 },
  });

  C({
    id: 'dsa-binary-search', cat: 'dsa', diff: 'Easy', title: 'Binary Search', tags: ['LeetCode', 'Coding Round'], fn: 'binary_search',
    prompt: `<p>Given a sorted list of <b>distinct</b> integers <code>nums</code>, return the index of <code>target</code>, or <code>-1</code> if it is absent. Your solution must run in <b>O(log n)</b> — the checker will measure it.</p>
${ex('nums = [-1,0,3,5,9,12], target = 9', '4')}${ex('nums = [-1,0,3,5,9,12], target = 2', '-1')}`,
    hints: ['Keep an invariant: if target exists, it is inside [lo, hi].', '<code>nums.index</code> and <code>in</code> are linear scans.'],
    starter: `def binary_search(nums: list[int], target: int) -> int:
    pass
`,
    solution: `def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
`,
    gen: `def gen(n, rnd):
    if n <= 64:
        nums = sorted(rnd.sample(range(-50, 50), n))
    else:
        nums = list(range(0, 3 * n, 3))
    if nums and rnd.random() < 0.6:
        target = rnd.choice(nums)
    else:
        target = rnd.randrange(-60, 3 * n + 60)
    return [nums, target]
`,
    examples: [[[-1, 0, 3, 5, 9, 12], 9], [[-1, 0, 3, 5, 9, 12], 2], [[5], 5]],
    complexity: { expected: 'O(log n)', slope: 0, start: 1024, max: 1 << 20 },
  });

  C({
    id: 'dsa-missing-number', cat: 'dsa', diff: 'Easy', title: 'Missing Number', tags: ['LeetCode', 'Interview'], fn: 'missing_number',
    prompt: `<p><code>nums</code> holds <code>n</code> distinct numbers taken from <code>0..n</code>. Return the one number in that range that is missing.</p>
${ex('nums = [3,0,1]', '2')}${ex('nums = [9,6,4,2,3,5,7,0,1]', '8')}`,
    hints: ['Gauss: 0 + 1 + … + n = n(n+1)/2. XOR also works.'],
    starter: `def missing_number(nums: list[int]) -> int:
    pass
`,
    solution: `def missing_number(nums):
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)
`,
    gen: `def gen(n, rnd):
    nums = list(range(n + 1))
    nums.pop(rnd.randrange(n + 1))
    rnd.shuffle(nums)
    return [nums]
`,
    examples: [[[3, 0, 1]], [[0, 1]], [[9, 6, 4, 2, 3, 5, 7, 0, 1]]],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 17 },
  });

  C({
    id: 'dsa-stock', cat: 'dsa', diff: 'Easy', title: 'Best Time to Buy and Sell Stock', tags: ['LeetCode', 'Interview'], fn: 'maxProfit',
    prompt: `<p><code>prices[i]</code> is the price on day <code>i</code>. Choose one day to buy and a later day to sell. Return the maximum profit, or <code>0</code> if no profit is possible.</p>
${ex('prices = [7,1,5,3,6,4]', '5', 'Buy at 1, sell at 6.')}`,
    hints: ['Track the minimum price seen so far.'],
    starter: `class Solution:
    def maxProfit(self, prices: list[int]) -> int:
        pass
`,
    solution: `class Solution:
    def maxProfit(self, prices):
        best, lo = 0, float("inf")
        for p in prices:
            lo = min(lo, p)
            best = max(best, p - lo)
        return best
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(0, 10000) for _ in range(max(n, 1))]]
`,
    examples: [[[7, 1, 5, 3, 6, 4]], [[7, 6, 4, 3, 1]]],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 17 },
  });

  C({
    id: 'dsa-first-unique', cat: 'dsa', diff: 'Easy', title: 'First Unique Character', tags: ['LeetCode', 'Coding Round'], fn: 'first_unique_char',
    prompt: `<p>Return the index of the first character in <code>s</code> that appears exactly once, or <code>-1</code>.</p>
${ex('s = "leetcode"', '0')}${ex('s = "loveleetcode"', '2')}${ex('s = "aabb"', '-1')}`,
    hints: ['Count first (collections.Counter), then scan.', 'Calling s.count() inside a loop is O(n²).'],
    starter: `def first_unique_char(s: str) -> int:
    pass
`,
    solution: `def first_unique_char(s):
    from collections import Counter
    c = Counter(s)
    for i, ch in enumerate(s):
        if c[ch] == 1:
            return i
    return -1
`,
    gen: `def gen(n, rnd):
    if n <= 30:
        alpha = "abcdefghij"[: max(1, n // 2 + 1)]
        return ["".join(rnd.choice(alpha) for _ in range(n))]
    s = [rnd.choice("abcdefghijklmnopqrstuvwxyz") for _ in range(n)]
    s += list("abcdefghijklmnopqrstuvwxyz")
    return ["".join(s)]
`,
    examples: [['leetcode'], ['loveleetcode'], ['aabb']],
    complexity: { expected: 'O(n)', slope: 1, start: 512, max: 1 << 16 },
  });

  C({
    id: 'dsa-climb-stairs', cat: 'dsa', diff: 'Easy', title: 'Climbing Stairs', tags: ['LeetCode', 'DP'], fn: 'climbStairs',
    prompt: `<p>You climb a staircase of <code>n</code> steps taking 1 or 2 steps at a time. In how many distinct ways can you reach the top?</p>
${ex('n = 3', '3', '1+1+1, 1+2, 2+1')}
<p class="muted">Plain recursion works for small n but the complexity checker will catch it.</p>`,
    hints: ['ways(n) = ways(n−1) + ways(n−2). Keep only the last two values.'],
    starter: `class Solution:
    def climbStairs(self, n: int) -> int:
        pass
`,
    solution: `class Solution:
    def climbStairs(self, n):
        a, b = 1, 1
        for _ in range(n):
            a, b = b, a + b
        return a
`,
    gen: `def gen(n, rnd):
    return [max(1, n)]
`,
    small: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15],
    examples: [[2], [3], [5]],
    complexity: { expected: 'O(n)', slope: 1, start: 32, max: 512 },
  });

  C({
    id: 'dsa-max-subarray', cat: 'dsa', diff: 'Medium', title: 'Maximum Subarray (Kadane)', tags: ['LeetCode', 'Interview'], fn: 'maxSubArray',
    prompt: `<p>Find the contiguous, non-empty subarray with the largest sum and return that sum.</p>
${ex('nums = [-2,1,-3,4,-1,2,1,-5,4]', '6', '[4,-1,2,1] has sum 6.')}`,
    hints: ['At each index: extend the previous run or start fresh — whichever is larger.'],
    starter: `class Solution:
    def maxSubArray(self, nums: list[int]) -> int:
        pass
`,
    solution: `class Solution:
    def maxSubArray(self, nums):
        best = cur = nums[0]
        for x in nums[1:]:
            cur = max(x, cur + x)
            best = max(best, cur)
        return best
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(-100, 100) for _ in range(max(n, 1))]]
`,
    examples: [[[-2, 1, -3, 4, -1, 2, 1, -5, 4]], [[1]], [[5, 4, -1, 7, 8]]],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-longest-substring', cat: 'dsa', diff: 'Medium', title: 'Longest Substring Without Repeats', tags: ['LeetCode', 'Interview'], fn: 'lengthOfLongestSubstring',
    prompt: `<p>Return the length of the longest substring of <code>s</code> with no repeated characters.</p>
${ex('s = "abcabcbb"', '3', '"abc"')}${ex('s = "pwwkew"', '3', '"wke"')}`,
    hints: ['Sliding window: remember the last index of each character and jump the left edge.'],
    starter: `class Solution:
    def lengthOfLongestSubstring(self, s: str) -> int:
        pass
`,
    solution: `class Solution:
    def lengthOfLongestSubstring(self, s):
        last = {}
        start = best = 0
        for i, ch in enumerate(s):
            if ch in last and last[ch] >= start:
                start = last[ch] + 1
            last[ch] = i
            best = max(best, i - start + 1)
        return best
`,
    gen: `def gen(n, rnd):
    if n <= 40:
        return ["".join(rnd.choice("abcde") for _ in range(n))]
    codes = rnd.sample(range(256, 256 + 2 * n), n)
    return ["".join(chr(c) for c in codes)]
`,
    examples: [['abcabcbb'], ['bbbbb'], ['pwwkew'], ['']],
    complexity: { expected: 'O(n)', slope: 1, start: 128, max: 1 << 14 },
  });

  C({
    id: 'dsa-group-anagrams', cat: 'dsa', diff: 'Medium', title: 'Group Anagrams', tags: ['LeetCode', 'Interview'], fn: 'groupAnagrams',
    prompt: `<p>Group the strings that are anagrams of each other. Groups and the words inside them may be in any order.</p>
${ex('strs = ["eat","tea","tan","ate","nat","bat"]', '[["bat"],["nat","tan"],["ate","eat","tea"]]')}`,
    hints: ['Anagrams share the same sorted string (or the same 26-letter count tuple). Use it as a dict key.'],
    starter: `class Solution:
    def groupAnagrams(self, strs: list[str]) -> list[list[str]]:
        pass
`,
    solution: `class Solution:
    def groupAnagrams(self, strs):
        groups = {}
        for w in strs:
            groups.setdefault("".join(sorted(w)), []).append(w)
        return list(groups.values())
`,
    gen: `def gen(n, rnd):
    alpha, hi = ("abc", 4) if n <= 20 else ("abcdefghijklmnop", 6)
    return [["".join(rnd.choice(alpha) for _ in range(rnd.randint(0, hi))) for _ in range(n)]]
`,
    compare: 'nested_unordered',
    examples: [[['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], [['']], [['a']]],
    complexity: { expected: 'O(n · k log k)', slope: 1, start: 256, max: 1 << 15 },
  });

  C({
    id: 'dsa-top-k', cat: 'dsa', diff: 'Medium', title: 'Top K Frequent Elements', tags: ['LeetCode', 'Interview'], fn: 'topKFrequent',
    prompt: `<p>Return the <code>k</code> most frequent elements of <code>nums</code>, in any order. If several elements tie for the last place, any of them is accepted.</p>
${ex('nums = [1,1,1,2,2,3], k = 2', '[1, 2]')}`,
    hints: ['Counter + heap gives O(n log k); bucket sort by frequency gives O(n).'],
    starter: `class Solution:
    def topKFrequent(self, nums: list[int], k: int) -> list[int]:
        pass
`,
    solution: `class Solution:
    def topKFrequent(self, nums, k):
        from collections import Counter
        return [x for x, _ in Counter(nums).most_common(k)]
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    nums = [rnd.randrange(max(1, n // 3)) for _ in range(n)]
    k = rnd.randint(1, min(5, len(set(nums))))
    return [nums, k]
`,
    check: `def check(args, expected, got):
    from collections import Counter
    nums, k = args
    c = Counter(nums)
    try:
        g = list(got)
    except TypeError:
        return False
    if len(g) != k or len(set(g)) != k or any(x not in c for x in g):
        return False
    return sorted((c[x] for x in g), reverse=True) == sorted(c.values(), reverse=True)[:k]
`,
    examples: [[[1, 1, 1, 2, 2, 3], 2], [[1], 1]],
    complexity: { expected: 'O(n log k)', slope: 1, start: 256, max: 1 << 15 },
  });

  C({
    id: 'dsa-product-except-self', cat: 'dsa', diff: 'Medium', title: 'Product of Array Except Self', tags: ['LeetCode', 'Interview'], fn: 'productExceptSelf',
    prompt: `<p>Return an array where <code>answer[i]</code> is the product of every element except <code>nums[i]</code>. Do it in O(n) <b>without division</b>.</p>
${ex('nums = [1,2,3,4]', '[24, 12, 8, 6]')}${ex('nums = [-1,1,0,-3,3]', '[0, 0, 9, 0, 0]')}`,
    hints: ['answer[i] = (product of everything left of i) × (product of everything right of i).'],
    starter: `class Solution:
    def productExceptSelf(self, nums: list[int]) -> list[int]:
        pass
`,
    solution: `class Solution:
    def productExceptSelf(self, nums):
        n = len(nums)
        out = [1] * n
        p = 1
        for i in range(n):
            out[i] = p
            p *= nums[i]
        p = 1
        for i in range(n - 1, -1, -1):
            out[i] *= p
            p *= nums[i]
        return out
`,
    gen: `def gen(n, rnd):
    n = max(n, 2)
    if n <= 20:
        return [[rnd.randint(-3, 3) for _ in range(n)]]
    return [[rnd.choice([1, -1]) for _ in range(n)]]
`,
    examples: [[[1, 2, 3, 4]], [[-1, 1, 0, -3, 3]]],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-kth-largest', cat: 'dsa', diff: 'Medium', title: 'Kth Largest Element', tags: ['LeetCode', 'Coding Round'], fn: 'findKthLargest',
    prompt: `<p>Return the <code>k</code>-th largest element of <code>nums</code> (in sorted order, not the k-th distinct).</p>
${ex('nums = [3,2,1,5,6,4], k = 2', '5')}${ex('nums = [3,2,3,1,2,4,5,5,6], k = 4', '4')}`,
    hints: ['Keep a min-heap of size k (heapq). Quickselect averages O(n).'],
    starter: `class Solution:
    def findKthLargest(self, nums: list[int], k: int) -> int:
        pass
`,
    solution: `class Solution:
    def findKthLargest(self, nums, k):
        import heapq
        h = []
        for x in nums:
            heapq.heappush(h, x)
            if len(h) > k:
                heapq.heappop(h)
        return h[0]
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    nums = [rnd.randint(-10 ** 4, 10 ** 4) for _ in range(n)]
    return [nums, rnd.randint(1, n)]
`,
    examples: [[[3, 2, 1, 5, 6, 4], 2], [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4]],
    complexity: { expected: 'O(n log k)', slope: 1, start: 256, max: 1 << 15, mutates: true },
  });

  C({
    id: 'dsa-3sum', cat: 'dsa', diff: 'Medium', title: '3Sum', tags: ['LeetCode', 'Interview'], fn: 'threeSum',
    prompt: `<p>Return all <b>unique</b> triplets <code>[a, b, c]</code> from <code>nums</code> with <code>a + b + c == 0</code>. Order of triplets and of numbers inside a triplet doesn't matter.</p>
${ex('nums = [-1,0,1,2,-1,-4]', '[[-1,-1,2],[-1,0,1]]')}${ex('nums = [0,0,0]', '[[0,0,0]]')}`,
    hints: ['Sort, fix the first element, then two pointers on the rest. Skip duplicates.'],
    starter: `class Solution:
    def threeSum(self, nums: list[int]) -> list[list[int]]:
        pass
`,
    solution: `class Solution:
    def threeSum(self, nums):
        nums = sorted(nums)
        res = []
        n = len(nums)
        for i in range(n - 2):
            if i > 0 and nums[i] == nums[i - 1]:
                continue
            lo, hi = i + 1, n - 1
            while lo < hi:
                s = nums[i] + nums[lo] + nums[hi]
                if s < 0:
                    lo += 1
                elif s > 0:
                    hi -= 1
                else:
                    res.append([nums[i], nums[lo], nums[hi]])
                    while lo < hi and nums[lo] == nums[lo + 1]:
                        lo += 1
                    while lo < hi and nums[hi] == nums[hi - 1]:
                        hi -= 1
                    lo += 1
                    hi -= 1
        return res
`,
    gen: `def gen(n, rnd):
    m = max(3, n)
    return [[rnd.randint(-m, m) for _ in range(n)]]
`,
    compare: 'nested_unordered',
    examples: [[[-1, 0, 1, 2, -1, -4]], [[0, 1, 1]], [[0, 0, 0]]],
    complexity: { expected: 'O(n²)', slope: 2, start: 64, max: 1 << 11, mutates: true },
  });

  C({
    id: 'dsa-num-islands', cat: 'dsa', diff: 'Medium', title: 'Number of Islands', tags: ['LeetCode', 'Graphs'], fn: 'numIslands',
    prompt: `<p><code>grid</code> is a 2-D list of <code>"1"</code> (land) and <code>"0"</code> (water). Count the islands — groups of land connected horizontally or vertically.</p>
${ex('grid = [["1","1","0","0","0"],\n        ["1","1","0","0","0"],\n        ["0","0","1","0","0"],\n        ["0","0","0","1","1"]]', '3')}`,
    hints: ['Scan cells; on unvisited land, flood-fill (BFS/DFS) it and count one island.', 'An explicit stack avoids recursion-depth limits.'],
    starter: `class Solution:
    def numIslands(self, grid: list[list[str]]) -> int:
        pass
`,
    solution: `class Solution:
    def numIslands(self, grid):
        if not grid:
            return 0
        R, C = len(grid), len(grid[0])
        seen = [[False] * C for _ in range(R)]
        count = 0
        for r in range(R):
            for c in range(C):
                if grid[r][c] == "1" and not seen[r][c]:
                    count += 1
                    stack = [(r, c)]
                    seen[r][c] = True
                    while stack:
                        y, x = stack.pop()
                        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                            ny, nx = y + dy, x + dx
                            if 0 <= ny < R and 0 <= nx < C and grid[ny][nx] == "1" and not seen[ny][nx]:
                                seen[ny][nx] = True
                                stack.append((ny, nx))
        return count
`,
    gen: `def gen(n, rnd):
    side = max(1, int(n ** 0.5))
    return [[["1" if rnd.random() < 0.45 else "0" for _ in range(side)] for _ in range(side)]]
`,
    small: [1, 4, 9, 16, 25, 36, 49],
    examples: [
      [[['1', '1', '1', '1', '0'], ['1', '1', '0', '1', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '0', '0', '0']]],
      [[['1', '1', '0', '0', '0'], ['1', '1', '0', '0', '0'], ['0', '0', '1', '0', '0'], ['0', '0', '0', '1', '1']]],
    ],
    complexity: { expected: 'O(rows · cols)', slope: 1, start: 256, max: 1 << 16, mutates: true },
  });

  C({
    id: 'dsa-merge-intervals', cat: 'dsa', diff: 'Medium', title: 'Merge Intervals', tags: ['LeetCode', 'Interview'], fn: 'merge',
    prompt: `<p>Merge all overlapping intervals (touching intervals like <code>[1,4]</code> and <code>[4,5]</code> overlap) and return the result.</p>
${ex('intervals = [[1,3],[2,6],[8,10],[15,18]]', '[[1,6],[8,10],[15,18]]')}`,
    hints: ['Sort by start; then each interval either extends the last merged one or starts a new one.'],
    starter: `class Solution:
    def merge(self, intervals: list[list[int]]) -> list[list[int]]:
        pass
`,
    solution: `class Solution:
    def merge(self, intervals):
        out = []
        for s, e in sorted(intervals):
            if out and s <= out[-1][1]:
                out[-1][1] = max(out[-1][1], e)
            else:
                out.append([s, e])
        return out
`,
    gen: `def gen(n, rnd):
    res = []
    for _ in range(max(n, 1)):
        s = rnd.randint(0, 3 * max(n, 1))
        res.append([s, s + rnd.randint(0, 6)])
    return [res]
`,
    compare: 'unordered',
    examples: [[[[1, 3], [2, 6], [8, 10], [15, 18]]], [[[1, 4], [4, 5]]]],
    complexity: { expected: 'O(n log n)', slope: 1, start: 256, max: 1 << 15, mutates: true },
  });

  C({
    id: 'dsa-coin-change', cat: 'dsa', diff: 'Medium', title: 'Coin Change', tags: ['LeetCode', 'DP'], fn: 'coinChange',
    prompt: `<p>Given coin denominations <code>coins</code> (unlimited supply) and an <code>amount</code>, return the fewest coins that make up the amount, or <code>-1</code> if impossible.</p>
${ex('coins = [1,2,5], amount = 11', '3', '5 + 5 + 1')}${ex('coins = [2], amount = 3', '-1')}`,
    hints: ['Bottom-up DP: dp[a] = 1 + min(dp[a − c]) over coins c.'],
    starter: `class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:
        pass
`,
    solution: `class Solution:
    def coinChange(self, coins, amount):
        INF = amount + 1
        dp = [0] + [INF] * amount
        for a in range(1, amount + 1):
            for c in coins:
                if c <= a and dp[a - c] + 1 < dp[a]:
                    dp[a] = dp[a - c] + 1
        return dp[amount] if dp[amount] != INF else -1
`,
    gen: `def gen(n, rnd):
    if n <= 30:
        coins = sorted(rnd.sample(range(1, 13), rnd.randint(1, 4)))
        return [coins, n]
    return [[5, 7, 11, 13], n]
`,
    small: [0, 1, 2, 3, 5, 6, 7, 9, 11, 13, 14],
    examples: [[[1, 2, 5], 11], [[2], 3], [[1], 0]],
    complexity: { expected: 'O(amount · coins)', slope: 1, start: 64, max: 1 << 11 },
  });

  C({
    id: 'dsa-course-schedule', cat: 'dsa', diff: 'Medium', title: 'Course Schedule', tags: ['LeetCode', 'Graphs'], fn: 'canFinish',
    prompt: `<p>There are <code>numCourses</code> courses labelled <code>0..numCourses-1</code>. <code>prerequisites[i] = [a, b]</code> means you must take <code>b</code> before <code>a</code>. Return <code>True</code> if you can finish every course.</p>
${ex('numCourses = 2, prerequisites = [[1,0]]', 'True')}${ex('numCourses = 2, prerequisites = [[1,0],[0,1]]', 'False')}`,
    hints: ["It's cycle detection on a directed graph — Kahn's topological sort with in-degrees."],
    starter: `class Solution:
    def canFinish(self, numCourses: int, prerequisites: list[list[int]]) -> bool:
        pass
`,
    solution: `class Solution:
    def canFinish(self, numCourses, prerequisites):
        from collections import deque
        g = [[] for _ in range(numCourses)]
        indeg = [0] * numCourses
        for a, b in prerequisites:
            g[b].append(a)
            indeg[a] += 1
        q = deque(i for i in range(numCourses) if indeg[i] == 0)
        done = 0
        while q:
            u = q.popleft()
            done += 1
            for v in g[u]:
                indeg[v] -= 1
                if indeg[v] == 0:
                    q.append(v)
        return done == numCourses
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    edges = []
    for _ in range(2 * n):
        a, b = rnd.randrange(n), rnd.randrange(n)
        if a > b:
            edges.append([a, b])
    if 2 <= n <= 30 and rnd.random() < 0.5:
        edges.append([0, n - 1])
    return [n, edges]
`,
    examples: [[2, [[1, 0]]], [2, [[1, 0], [0, 1]]]],
    complexity: { expected: 'O(V + E)', slope: 1, start: 256, max: 1 << 14 },
  });

  C({
    id: 'dsa-lis', cat: 'dsa', diff: 'Hard', title: 'Longest Increasing Subsequence', tags: ['LeetCode', 'DP'], fn: 'lengthOfLIS',
    prompt: `<p>Return the length of the longest strictly increasing subsequence of <code>nums</code>. The O(n²) DP is correct, but this problem expects <b>O(n log n)</b>.</p>
${ex('nums = [10,9,2,5,3,7,101,18]', '4', '[2,3,7,101]')}`,
    hints: ['Keep tails[i] = smallest tail of an increasing subsequence of length i+1. Use bisect.'],
    starter: `class Solution:
    def lengthOfLIS(self, nums: list[int]) -> int:
        pass
`,
    solution: `class Solution:
    def lengthOfLIS(self, nums):
        import bisect
        tails = []
        for x in nums:
            i = bisect.bisect_left(tails, x)
            if i == len(tails):
                tails.append(x)
            else:
                tails[i] = x
        return len(tails)
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(-10 ** 4, 10 ** 4) for _ in range(max(n, 1))]]
`,
    examples: [[[10, 9, 2, 5, 3, 7, 101, 18]], [[0, 1, 0, 3, 2, 3]], [[7, 7, 7, 7]]],
    complexity: { expected: 'O(n log n)', slope: 1, start: 128, max: 1 << 15 },
  });

  C({
    id: 'dsa-trap', cat: 'dsa', diff: 'Hard', title: 'Trapping Rain Water', tags: ['LeetCode', 'Interview'], fn: 'trap',
    prompt: `<p><code>height</code> is an elevation map where each bar has width 1. How much rain water can it trap?</p>
${ex('height = [0,1,0,2,1,0,1,3,2,1,2,1]', '6')}${ex('height = [4,2,0,3,2,5]', '9')}`,
    hints: ['Water at i = min(maxLeft, maxRight) − height[i].', 'Two pointers let you do it in O(1) extra space.'],
    starter: `class Solution:
    def trap(self, height: list[int]) -> int:
        pass
`,
    solution: `class Solution:
    def trap(self, height):
        l, r = 0, len(height) - 1
        lm = rm = water = 0
        while l < r:
            if height[l] < height[r]:
                lm = max(lm, height[l])
                water += lm - height[l]
                l += 1
            else:
                rm = max(rm, height[r])
                water += rm - height[r]
                r -= 1
        return water
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(0, 20) for _ in range(n)]]
`,
    examples: [[[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], [[4, 2, 0, 3, 2, 5]]],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-median-two', cat: 'dsa', diff: 'Hard', title: 'Median of Two Sorted Arrays', tags: ['LeetCode', 'Binary Search'], fn: 'findMedianSortedArrays',
    prompt: `<p>Given two sorted arrays, return the median of their combined elements as a float. Required: <b>O(log(m+n))</b> — merging the arrays is O(m+n) and the checker will flag it.</p>
${ex('nums1 = [1,3], nums2 = [2]', '2.0')}${ex('nums1 = [1,2], nums2 = [3,4]', '2.5')}`,
    hints: ['Binary-search a partition of the shorter array so that left halves ≤ right halves.'],
    starter: `class Solution:
    def findMedianSortedArrays(self, nums1: list[int], nums2: list[int]) -> float:
        pass
`,
    solution: `class Solution:
    def findMedianSortedArrays(self, nums1, nums2):
        A, B = nums1, nums2
        if len(A) > len(B):
            A, B = B, A
        m, n = len(A), len(B)
        half = (m + n + 1) // 2
        lo, hi = 0, m
        while lo <= hi:
            i = (lo + hi) // 2
            j = half - i
            al = A[i - 1] if i > 0 else float("-inf")
            ar = A[i] if i < m else float("inf")
            bl = B[j - 1] if j > 0 else float("-inf")
            br = B[j] if j < n else float("inf")
            if al <= br and bl <= ar:
                if (m + n) % 2:
                    return float(max(al, bl))
                return (max(al, bl) + min(ar, br)) / 2
            if al > br:
                hi = i - 1
            else:
                lo = i + 1
`,
    gen: `def gen(n, rnd):
    if n <= 40:
        a = sorted(rnd.randint(-20, 20) for _ in range(rnd.randint(0, n)))
        b = sorted(rnd.randint(-20, 20) for _ in range(rnd.randint(0 if a else 1, max(1, n))))
        return [a, b]
    return [list(range(0, 3 * n, 3)), list(range(1, 2 * n, 2))]
`,
    compare: 'float',
    examples: [[[1, 3], [2]], [[1, 2], [3, 4]], [[], [1]]],
    complexity: { expected: 'O(log(m+n))', slope: 0, start: 1024, max: 1 << 20 },
  });

  C({
    id: 'dsa-edit-distance', cat: 'dsa', diff: 'Hard', title: 'Edit Distance', tags: ['LeetCode', 'DP'], fn: 'minDistance',
    prompt: `<p>Return the minimum number of insert, delete, or replace operations to turn <code>word1</code> into <code>word2</code>.</p>
${ex('word1 = "horse", word2 = "ros"', '3')}${ex('word1 = "intention", word2 = "execution"', '5')}`,
    hints: ['dp[i][j] = distance between the first i chars and the first j chars. Rolling rows save memory.'],
    starter: `class Solution:
    def minDistance(self, word1: str, word2: str) -> int:
        pass
`,
    solution: `class Solution:
    def minDistance(self, word1, word2):
        m, n = len(word1), len(word2)
        prev = list(range(n + 1))
        for i in range(1, m + 1):
            cur = [i] + [0] * n
            for j in range(1, n + 1):
                if word1[i - 1] == word2[j - 1]:
                    cur[j] = prev[j - 1]
                else:
                    cur[j] = 1 + min(prev[j], cur[j - 1], prev[j - 1])
            prev = cur
        return prev[n]
`,
    gen: `def gen(n, rnd):
    a = "".join(rnd.choice("abcd") for _ in range(n))
    b = "".join(rnd.choice("abcd") for _ in range(max(0, n + rnd.randint(-2, 2))))
    return [a, b]
`,
    small: [0, 1, 2, 3, 4, 5, 6, 7],
    examples: [['horse', 'ros'], ['intention', 'execution'], ['', 'abc']],
    complexity: { expected: 'O(m · n)', slope: 2, start: 16, max: 1 << 10 },
  });

  C({
    id: 'dsa-dijkstra', cat: 'dsa', diff: 'Hard', title: 'Shortest Paths (Dijkstra)', tags: ['Interview', 'Graphs'], fn: 'shortest_paths',
    prompt: `<p>A directed graph has <code>n</code> nodes and weighted edges <code>[u, v, w]</code> with <code>w &gt; 0</code>. Return the list of shortest distances from <code>src</code> to every node, using <code>-1</code> for unreachable nodes.</p>
${ex('n = 4, edges = [[0,1,4],[0,2,1],[2,1,2],[1,3,1],[2,3,5]], src = 0', '[0, 3, 1, 4]')}`,
    hints: ['Min-heap of (dist, node); skip stale heap entries.', 'Bellman–Ford is O(V·E) — too slow here.'],
    starter: `def shortest_paths(n: int, edges: list[list[int]], src: int) -> list[int]:
    pass
`,
    solution: `def shortest_paths(n, edges, src):
    import heapq
    g = [[] for _ in range(n)]
    for u, v, w in edges:
        g[u].append((v, w))
    dist = [-1] * n
    pq = [(0, src)]
    best = {src: 0}
    while pq:
        d, u = heapq.heappop(pq)
        if dist[u] != -1:
            continue
        dist[u] = d
        for v, w in g[u]:
            nd = d + w
            if dist[v] == -1 and nd < best.get(v, float("inf")):
                best[v] = nd
                heapq.heappush(pq, (nd, v))
    return dist
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    m = 3 * n if n > 1 else 0
    edges = [[rnd.randrange(n), rnd.randrange(n), rnd.randint(1, 20)] for _ in range(m)]
    return [n, edges, rnd.randrange(n)]
`,
    examples: [[4, [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 1], [2, 3, 5]], 0], [3, [[0, 1, 2]], 1]],
    complexity: { expected: 'O((V + E) log V)', slope: 1, start: 128, max: 1 << 14 },
  });

  /* ============================== DSA — MCQ ============================== */

  M('dsa', 'Easy', 'Set membership cost',
    `What is the <b>average</b> time complexity of <code>x in s</code> when <code>s</code> is a Python <code>set</code>?`,
    ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 0,
    'Sets are hash tables: membership hashes x and probes a bucket — O(1) on average, O(n) only with pathological collisions. On a list, `in` is O(n).');
  M('dsa', 'Easy', 'Aliasing a list', 'What does this print?',
    ['[1, 2, 3]', '[1, 2, 3, 4]', 'Error', 'None'], 1,
    '`b = a` binds a second name to the same list object, so appending through b is visible through a. Use a.copy() or a[:] for a shallow copy.',
    `a = [1, 2, 3]
b = a
b.append(4)
print(a)`);
  M('dsa', 'Medium', 'Mutable default argument', 'What does this print?',
    ['[2]', '[1, 2]', '[2, 1]', 'TypeError'], 1,
    'Default values are evaluated once when the function is defined, so every call shares the same list. Use `bucket=None` and create the list inside.',
    `def add(item, bucket=[]):
    bucket.append(item)
    return bucket

add(1)
print(add(2))`);
  M('dsa', 'Easy', 'O(1) queue in Python', 'Which operation removes from the <b>front</b> of a sequence in O(1)?',
    ['list.pop(0)', 'collections.deque.popleft()', 'heapq.heappop()', 'sorted list + bisect'], 1,
    'list.pop(0) shifts every remaining element (O(n)). deque is a doubly-linked block structure with O(1) appends/pops on both ends — use it for BFS queues.');
  M('dsa', 'Medium', 'Max-heap with heapq', '<code>heapq</code> only provides a min-heap. What is the standard way to get max-heap behaviour for numbers?',
    ['heapq.heapify(reverse=True)', 'Push negated values and negate again on pop', 'Call heapq.nlargest after every push', 'Sort the list after each push'], 1,
    'Storing −x turns the smallest element into the largest original value. heapify has no reverse parameter.');
  M('dsa', 'Medium', 'Solve the recurrence', 'What does <code>T(n) = 2·T(n/2) + O(n)</code> solve to?',
    ['O(n)', 'O(n log n)', 'O(n²)', 'O(log n)'], 1,
    'Master theorem case 2: log₂2 = 1 matches the O(n) merge work, giving O(n log n) — the merge sort recurrence.');
  M('dsa', 'Easy', 'Unweighted shortest path', 'Which algorithm finds the fewest edges between two nodes in an <b>unweighted</b> graph?',
    ['DFS', 'BFS', 'Dijkstra with a max-heap', 'Topological sort'], 1,
    'BFS explores in layers of distance 0, 1, 2…, so the first time it reaches a node is via a shortest path. DFS gives no such guarantee.');
  M('dsa', 'Hard', "Python's sort guarantees", 'Which statement about <code>sorted()</code> / <code>list.sort()</code> is true?',
    ['Quicksort, unstable, O(n²) worst case', 'Timsort: stable, O(n log n) worst case, close to O(n) on nearly sorted input', 'Heapsort, unstable, O(1) extra space', 'Radix sort, O(n) always'], 1,
    'CPython uses Timsort (Powersort merge policy since 3.11): stable, adaptive to existing runs, O(n log n) worst case.');
  M('dsa', 'Hard', 'Amortised append', 'Why is <code>list.append</code> O(1) <i>amortised</i>?',
    ['Lists are linked lists', 'Capacity grows geometrically, so expensive resizes are rare', 'Python pre-allocates a million slots', 'The garbage collector compacts lists'], 1,
    'When full, the array is reallocated with extra room proportional to its size. The copy costs add up to O(n) over n appends.');
  M('dsa', 'Medium', 'Dict ordering', 'What does this print?',
    ["['a', 'b']", "['b', 'a']", "['b', 'a', 'b']", 'Order is undefined'], 1,
    'Since Python 3.7 dicts keep insertion order. Re-assigning an existing key updates the value but does not move the key.',
    `d = {}
d['b'] = 1
d['a'] = 2
d['b'] = 3
print(list(d))`);

  /* ============================== ML ============================== */

  C({
    id: 'ml-mse', cat: 'ml', diff: 'Easy', title: 'Mean Squared Error', tags: ['ML', 'Coding Round'], fn: 'mean_squared_error',
    prompt: `<p>Implement MSE without NumPy: the average of <code>(y_true[i] − y_pred[i])²</code>.</p>
${ex('y_true = [3, -0.5, 2, 7], y_pred = [2.5, 0.0, 2, 8]', '0.375')}`,
    starter: `def mean_squared_error(y_true: list[float], y_pred: list[float]) -> float:
    pass
`,
    solution: `def mean_squared_error(y_true, y_pred):
    return sum((a - b) ** 2 for a, b in zip(y_true, y_pred)) / len(y_true)
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    yt = [round(rnd.uniform(-10, 10), 3) for _ in range(n)]
    yp = [round(v + rnd.uniform(-2, 2), 3) for v in yt]
    return [yt, yp]
`,
    compare: 'float',
    examples: [[[3, -0.5, 2, 7], [2.5, 0.0, 2, 8]], [[1, 1], [1, 1]]],
    complexity: { expected: 'O(n)', slope: 1, start: 1024, max: 1 << 17 },
  });

  C({
    id: 'ml-softmax', cat: 'ml', diff: 'Medium', title: 'Numerically Stable Softmax', tags: ['ML', 'Interview'], fn: 'softmax',
    prompt: `<p>Return the softmax of <code>logits</code>: <code>exp(xᵢ) / Σ exp(xⱼ)</code>. Hidden tests include logits around <b>1000</b> — a naive <code>math.exp</code> overflows.</p>
${ex('logits = [1.0, 2.0, 3.0]', '[0.0900, 0.2447, 0.6652]')}${ex('logits = [1000.0, 1000.0]', '[0.5, 0.5]')}`,
    hints: ['softmax(x) = softmax(x − c) for any constant c. Pick c = max(x).'],
    starter: `import math

def softmax(logits: list[float]) -> list[float]:
    pass
`,
    solution: `def softmax(logits):
    import math
    m = max(logits)
    exps = [math.exp(x - m) for x in logits]
    s = sum(exps)
    return [e / s for e in exps]
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    base = rnd.choice([0, 0, 1000]) if n < 50 else 0
    return [[base + rnd.uniform(-5, 5) for _ in range(n)]]
`,
    compare: 'float',
    examples: [[[1.0, 2.0, 3.0]], [[1000.0, 1000.0]]],
    complexity: { expected: 'O(n)', slope: 1, start: 1024, max: 1 << 17 },
  });

  C({
    id: 'ml-prf', cat: 'ml', diff: 'Easy', title: 'Precision, Recall, F1', tags: ['ML', 'Coding Round'], fn: 'precision_recall_f1',
    prompt: `<p>Given binary labels <code>y_true</code> and predictions <code>y_pred</code> (0/1), return <code>[precision, recall, f1]</code>. If a denominator is 0, that metric is <code>0.0</code>.</p>
${ex('y_true = [1,0,1,1,0,1], y_pred = [1,0,0,1,1,1]', '[0.75, 0.75, 0.75]', 'TP=3, FP=1, FN=1')}`,
    starter: `def precision_recall_f1(y_true: list[int], y_pred: list[int]) -> list[float]:
    pass
`,
    solution: `def precision_recall_f1(y_true, y_pred):
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return [precision, recall, f1]
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    return [[rnd.randint(0, 1) for _ in range(n)], [rnd.randint(0, 1) for _ in range(n)]]
`,
    compare: 'float',
    examples: [[[1, 0, 1, 1, 0, 1], [1, 0, 0, 1, 1, 1]], [[0, 0], [0, 0]]],
    complexity: { expected: 'O(n)', slope: 1, start: 1024, max: 1 << 16 },
  });

  C({
    id: 'ml-knn', cat: 'ml', diff: 'Medium', title: 'k-Nearest Neighbours Classifier', tags: ['ML', 'Interview'], fn: 'knn_predict',
    prompt: `<p>Predict the label of point <code>x</code> by majority vote of its <code>k</code> nearest training points (Euclidean distance). If two training points are equally far, the one with the <b>smaller index</b> counts as closer. If the vote ties, return the <b>smallest</b> label.</p>
${ex('X_train = [[0,0],[10,10],[11,11]], y_train = [0,1,1], x = [9,9], k = 1', '1')}`,
    hints: ['Sort (distance², index) pairs — no need for sqrt. heapq.nsmallest(k, …) is O(n log k).'],
    starter: `def knn_predict(X_train, y_train, x, k):
    pass
`,
    solution: `def knn_predict(X_train, y_train, x, k):
    dists = sorted((sum((a - b) ** 2 for a, b in zip(p, x)), i) for i, p in enumerate(X_train))
    votes = {}
    for _, i in dists[:k]:
        votes[y_train[i]] = votes.get(y_train[i], 0) + 1
    best = max(votes.values())
    return min(label for label, c in votes.items() if c == best)
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    X = [[round(rnd.uniform(0, 10), 2), round(rnd.uniform(0, 10), 2)] for _ in range(n)]
    y = [rnd.randint(0, 2) for _ in range(n)]
    x = [round(rnd.uniform(0, 10), 2), round(rnd.uniform(0, 10), 2)]
    return [X, y, x, rnd.randint(1, min(n, 5))]
`,
    examples: [[[[0, 0], [10, 10], [11, 11]], [0, 1, 1], [9, 9], 1], [[[1, 1], [2, 2], [8, 8], [9, 9], [1, 2]], [0, 0, 1, 1, 0], [1.5, 1.5], 3]],
    complexity: { expected: 'O(n log n)', slope: 1, start: 256, max: 1 << 14 },
  });

  M('ml', 'Easy', 'Spot the problem', 'Training accuracy is 99% but validation accuracy is 72%. What is most likely happening?',
    ['Underfitting (high bias)', 'Overfitting (high variance)', 'The dataset is perfectly balanced', 'The learning rate is too low'], 1,
    'A large train/validation gap means the model memorised training data. Fixes: more data, regularisation, simpler model, early stopping, augmentation.');
  M('ml', 'Medium', 'Data leakage', 'Which of these is data leakage?',
    ['Fitting a StandardScaler on the full dataset before the train/test split', 'Using k-fold cross-validation', 'A stratified train/test split', 'One-hot encoding a categorical column'], 0,
    'The scaler learns mean/variance from the test rows, leaking test information into training. Fit preprocessing on the train split only (e.g. inside a Pipeline).');
  M('ml', 'Medium', 'Imbalanced metrics', '1% of transactions are fraud. Which metric is <b>least</b> informative?',
    ['Accuracy', 'Recall', 'Precision–Recall AUC', 'F1 score'], 0,
    'Predicting "not fraud" for everything gets 99% accuracy while catching nothing. Use recall/precision, PR-AUC, or F1.');
  M('ml', 'Medium', 'Sparsity', 'Which regularisation tends to push weights to <b>exactly zero</b>?',
    ['L2 (Ridge)', 'L1 (Lasso)', 'Dropout', 'Batch normalisation'], 1,
    "L1's penalty has a corner at 0, so the optimum often lands on it — L1 doubles as feature selection. L2 shrinks weights smoothly but rarely to zero.");
  M('ml', 'Easy', 'Diverging loss', 'Training loss oscillates wildly and then explodes to NaN. Best first fix?',
    ['Lower the learning rate', 'Add more layers', 'Remove the validation set', 'Train for more epochs'], 0,
    'Steps that are too large overshoot the minimum. Lower the LR, add warmup, or clip gradients.');
  M('ml', 'Medium', 'Bagging vs boosting', 'Which statement is correct?',
    ['Random forests train trees sequentially on residuals', 'Gradient boosting trains trees sequentially to fix previous errors; random forests train independent trees on bootstrap samples', 'Both train exactly one deep tree', 'Boosting only reduces variance'], 1,
    'Bagging (RF) averages independent high-variance trees to cut variance. Boosting adds weak learners one after another to cut bias.');
  M('ml', 'Easy', 'K-means input', 'What must you choose before running K-means?',
    ['Class labels for every point', 'The number of clusters k', 'A decision tree depth', 'A learning-rate schedule'], 1,
    'K-means is unsupervised but needs k up front. Elbow plots or silhouette scores help pick it.');
  M('ml', 'Hard', 'k in k-NN', 'Increasing <code>k</code> in k-NN generally…',
    ['Increases variance and decreases bias', 'Decreases variance and increases bias', 'Has no effect', 'Increases both'], 1,
    'Larger k averages over more neighbours, giving smoother boundaries (less variance) at the cost of missing local structure (more bias).');
  M('ml', 'Easy', 'Precision formula', 'Precision = ?',
    ['TP / (TP + FN)', 'TP / (TP + FP)', '(TP + TN) / total', 'TN / (TN + FP)'], 1,
    'Precision: of everything predicted positive, how much was right. TP/(TP+FN) is recall.');

  /* ============================== AI ============================== */

  C({
    id: 'ai-topk-cosine', cat: 'ai', diff: 'Medium', title: 'Top-k Embedding Search', tags: ['AI', 'Coding Round'], fn: 'top_k_similar',
    prompt: `<p>The retrieval step of RAG: given a <code>query</code> embedding and a list of <code>docs</code> embeddings, return the indices of the <code>k</code> docs with the highest <b>cosine similarity</b>, best first. A zero vector has similarity 0. Ties go to the smaller index.</p>
${ex('query = [1,0], docs = [[0,1],[2,0],[1,1]], k = 2', '[1, 2]', 'similarities: 0, 1.0, 0.707')}`,
    hints: ['cos(a,b) = a·b / (|a|·|b|). heapq.nlargest gives O(n log k).'],
    starter: `import math

def top_k_similar(query: list[float], docs: list[list[float]], k: int) -> list[int]:
    pass
`,
    solution: `def top_k_similar(query, docs, k):
    import math
    def norm(v):
        return math.sqrt(sum(t * t for t in v))
    qn = norm(query)
    scored = []
    for i, d in enumerate(docs):
        dn = norm(d)
        sim = 0.0 if qn == 0 or dn == 0 else sum(a * b for a, b in zip(query, d)) / (qn * dn)
        scored.append((-sim, i))
    scored.sort()
    return [i for _, i in scored[:k]]
`,
    check: `def check(args, expected, got):
    import math
    query, docs, k = args
    def sim(i):
        d = docs[i]
        qn = math.sqrt(sum(t * t for t in query))
        dn = math.sqrt(sum(t * t for t in d))
        return 0.0 if qn == 0 or dn == 0 else sum(a * b for a, b in zip(query, d)) / (qn * dn)
    try:
        g = [int(i) for i in got]
    except Exception:
        return False
    if len(g) != len(expected) or len(set(g)) != len(g) or any(i < 0 or i >= len(docs) for i in g):
        return False
    return all(abs(sim(a) - sim(b)) < 1e-9 for a, b in zip(g, expected))
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    q = [rnd.uniform(-1, 1) for _ in range(8)]
    docs = [[rnd.uniform(-1, 1) for _ in range(8)] for _ in range(n)]
    return [q, docs, rnd.randint(1, min(n, 5))]
`,
    examples: [[[1, 0], [[0, 1], [2, 0], [1, 1]], 2], [[0, 0], [[1, 2], [3, 4]], 1]],
    complexity: { expected: 'O(n · d)', slope: 1, start: 256, max: 1 << 14 },
  });

  C({
    id: 'ai-bpe-pair', cat: 'ai', diff: 'Easy', title: 'BPE: Most Frequent Pair', tags: ['AI', 'Interview'], fn: 'most_frequent_pair',
    prompt: `<p>One step of Byte-Pair Encoding: return the most frequent <b>adjacent</b> pair in <code>tokens</code> as <code>[a, b]</code>. Break ties by the lexicographically smallest pair. Return <code>[]</code> if there are fewer than 2 tokens.</p>
${ex('tokens = ["l","o","w","l","o","w","e","r"]', '["l", "o"]', '("l","o") and ("o","w") both occur twice; ("l","o") is smaller.')}`,
    starter: `def most_frequent_pair(tokens: list[str]) -> list[str]:
    pass
`,
    solution: `def most_frequent_pair(tokens):
    counts = {}
    for a, b in zip(tokens, tokens[1:]):
        counts[(a, b)] = counts.get((a, b), 0) + 1
    if not counts:
        return []
    best = max(counts.values())
    return list(min(p for p, c in counts.items() if c == best))
`,
    gen: `def gen(n, rnd):
    return [[rnd.choice("abcde") for _ in range(n)]]
`,
    examples: [[['l', 'o', 'w', 'l', 'o', 'w', 'e', 'r']], [['a']], [['b', 'a', 'b', 'a']]],
    complexity: { expected: 'O(n)', slope: 1, start: 512, max: 1 << 16 },
  });

  M('ai', 'Medium', 'Attention cost', 'Standard self-attention over a sequence of length <code>n</code> costs how much time (and memory for the score matrix)?',
    ['O(n)', 'O(n log n)', 'O(n²)', 'O(1)'], 2,
    'Every token attends to every other token, producing an n×n score matrix. That quadratic cost motivates FlashAttention, sparse attention, and similar methods.');
  M('ai', 'Easy', 'Why RAG', 'What is the main purpose of Retrieval-Augmented Generation?',
    ['Compress model weights', 'Ground answers in documents retrieved at query time', 'Make training faster', 'Replace the tokenizer'], 1,
    'RAG fetches relevant passages (usually by embedding similarity) and puts them in the prompt, so answers can use fresh or private data and cite sources.');
  M('ai', 'Easy', 'Temperature', 'Raising the sampling temperature…',
    ['Makes the output more deterministic', 'Flattens the token distribution, so output is more diverse and random', 'Increases the context window', 'Reduces latency'], 1,
    'Logits are divided by T before softmax. T→0 approaches greedy decoding; T>1 spreads probability onto less likely tokens.');
  M('ai', 'Medium', 'Scaled dot-product', 'Why is <code>QKᵀ</code> divided by <code>√d_k</code> in attention?',
    ['To turn scores into probabilities', 'To stop dot products growing with dimension and saturating the softmax', 'To save memory', 'It is required for causal masking'], 1,
    'With unit-variance components, q·k has variance d_k. Large logits push softmax into tiny-gradient regions; dividing by √d_k keeps the variance at about 1.');
  M('ai', 'Easy', 'Comparing embeddings', 'Which metric is most commonly used to compare text embeddings in vector search?',
    ['Cosine similarity', 'Hamming distance on raw text', 'Levenshtein distance', 'Jaccard over characters'], 0,
    'Cosine similarity (or a dot product on normalised vectors) measures direction, which is where embedding models encode meaning.');
  M('ai', 'Medium', 'LoRA', 'LoRA fine-tuning works by…',
    ['Retraining all weights in fp64', 'Freezing the base weights and learning small low-rank update matrices', 'Pruning attention heads', 'Distilling into a smaller model'], 1,
    'W + BA with rank r ≪ d trains under 1% of the parameters. Adapters are small, swappable, and cheap to train.');
  M('ai', 'Hard', 'Vanishing gradients', 'What helped most against vanishing gradients in very deep networks?',
    ['Sigmoid activations everywhere', 'ReLU-family activations plus residual (skip) connections', 'Larger batch size alone', 'Removing bias terms'], 1,
    "Sigmoid saturates (derivative ≤ 0.25). ReLU's gradient is 1 for positive inputs, and residual paths give gradients an identity highway through the network.");
  M('ai', 'Medium', 'Reducing hallucination', 'Which approach best reduces hallucinated facts in an LLM app?',
    ['Increase temperature', 'Ground in retrieved sources, ask for citations, and allow "I don\'t know"', 'Always use shorter prompts', 'Remove the system prompt'], 1,
    'Grounding plus explicit permission to abstain, and checking claims against sources, works better than sampling tweaks.');
  M('ai', 'Easy', 'Tokenizers', 'How does a BPE tokenizer build its vocabulary?',
    ['By splitting on whitespace only', 'By repeatedly merging the most frequent adjacent symbol pair', 'By hashing whole words', 'From an English dictionary'], 1,
    'Start from bytes or characters and greedily merge the most frequent pair until the vocabulary size is reached. You implemented one step of this in "BPE: Most Frequent Pair".');

  /* ============================== Git ============================== */

  M('git', 'Easy', 'Undo the last commit', 'You committed too early. How do you undo the last commit but <b>keep the changes staged</b>?',
    ['git reset --soft HEAD~1', 'git reset --hard HEAD~1', 'git revert HEAD --no-edit', 'git checkout HEAD~1'], 0,
    '--soft moves the branch pointer only. --mixed (the default) also unstages; --hard discards the changes as well.');
  M('git', 'Medium', 'Fixing shared history', 'A bad commit is already on <code>main</code> and teammates have pulled it. What is the safest fix?',
    ['git reset --hard then force-push', 'git revert <sha> and push', 'Delete and recreate main', 'git commit --amend'], 1,
    'revert adds a new commit that undoes the change without rewriting published history. Resetting a shared branch breaks everyone who pulled it.');
  M('git', 'Easy', 'fetch vs pull', 'Which is accurate?',
    ['fetch downloads and merges', 'pull = fetch + merge (or rebase); fetch only updates remote-tracking refs', 'They are identical', 'fetch pushes your commits'], 1,
    'fetch is always safe: it updates origin/* without touching your branches. pull also integrates the changes into the current branch.');
  M('git', 'Medium', 'Safer force push', 'You must rewrite a remote branch. Which push refuses if someone else pushed in the meantime?',
    ['git push --force', 'git push --force-with-lease', 'git push --all', 'git push --tags'], 1,
    "--force-with-lease only overwrites if the remote still points where you last saw it, so you can't wipe out a colleague's new commits.");
  M('git', 'Easy', 'Park your work', 'You need to switch branches but have half-done, uncommitted changes. What do you use?',
    ['git stash', 'git clean -fd', 'git reset --hard', 'git rm -r .'], 0,
    'git stash saves the working tree and index on a stack. Bring them back with git stash pop (or apply).');
  M('git', 'Medium', 'Take one commit', 'How do you apply a single commit from another branch onto the current branch?',
    ['git merge other', 'git cherry-pick <sha>', 'git rebase -i other', 'git bisect start'], 1,
    'cherry-pick replays that commit\'s diff as a new commit on HEAD.');
  M('git', 'Hard', 'Hunt a regression', 'Which command binary-searches history to find the commit that introduced a bug?',
    ['git blame', 'git bisect', 'git log --grep', 'git reflog'], 1,
    'Mark a good and a bad commit; bisect checks out midpoints until it isolates the culprit. git bisect run <test> automates it.');
  M('git', 'Hard', 'Recover lost commits', 'You ran <code>git reset --hard</code> and "lost" two commits. How do you get them back?',
    ['Use git reflog to find the old HEAD sha, then reset or branch to it', 'They are gone forever', 'git fsck --delete', 'git stash pop'], 0,
    'reflog records every position HEAD has had (kept for about 90 days by default). Commits stay recoverable until garbage collected.');
  M('git', 'Medium', 'Rebase caveat', 'What is the main danger of rebasing a branch that others have already pulled?',
    ['It creates merge commits', 'It rewrites history (new SHAs), so collaborators must reconcile diverged branches', 'It cannot resolve conflicts', 'It deletes the remote'], 1,
    'Golden rule: rebase local, unpublished work freely. Never rebase public history.');

  /* ============================== Docker ============================== */

  M('docker', 'Easy', 'Image vs container', 'Which statement is correct?',
    ['A container is a running (or stopped) instance of an image', 'An image is a running container', 'They are the same thing', 'An image is a virtual machine'], 0,
    'An image is an immutable, layered filesystem plus metadata. A container adds a writable layer and process isolation on top of it.');
  M('docker', 'Medium', 'Slow rebuilds', 'Every source-code change makes <code>pip install</code> run again. Why?',
    ['Slim images disable caching', '`COPY . .` invalidates the cache before pip install; copy requirements.txt and install first, then copy the code', 'WORKDIR breaks caching', 'CMD should be RUN'], 1,
    'A layer\'s cache is invalidated when its inputs change, along with every layer after it. Put rarely-changing steps first.',
    `FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["python", "app.py"]`);
  M('docker', 'Medium', 'Multi-stage builds', 'What is a multi-stage build for?',
    ['Running several containers at once', 'Building in a heavy stage, then copying only the artifacts into a small final image', 'Splitting an image across registries', 'Parallel CI jobs'], 1,
    'Compilers, dev dependencies, and caches stay in the builder stage, which gives a smaller, safer runtime image.');
  M('docker', 'Medium', 'CMD vs ENTRYPOINT', 'Which describes them correctly?',
    ["CMD can't be overridden", 'ENTRYPOINT sets the executable; CMD supplies default arguments that `docker run … args` replaces', 'They are identical', 'ENTRYPOINT runs at build time'], 1,
    'Common pattern: ENTRYPOINT ["python","app.py"] with CMD ["--port","8000"] as overridable defaults.');
  M('docker', 'Easy', 'Persisting data', 'Postgres data disappears when the container is removed. What do you use?',
    ["Write to the container's filesystem", 'A named volume (or bind mount) for the data directory', 'EXPOSE', 'ENV'], 1,
    "The container's writable layer is deleted along with the container. Volumes live independently of it.");
  M('docker', 'Easy', 'EXPOSE', 'What does <code>EXPOSE 8080</code> do?',
    ['Publishes the port on the host', 'Documents the port; you still need `-p 8080:8080` to publish it', 'Opens the host firewall', 'Starts a web server'], 1,
    'EXPOSE is metadata. Publishing happens with -p (or ports: in compose).');
  M('docker', 'Medium', 'Compose networking', 'In docker compose, how does the <code>app</code> service reach a Postgres service named <code>db</code>?',
    ['localhost:5432', 'db:5432 — services resolve each other by name on the project network', '127.0.0.1:5432', 'Only through host.docker.internal'], 1,
    "Inside a container, localhost is the container itself. Compose's embedded DNS maps service names to container IPs.");
  M('docker', 'Hard', 'Ignored SIGTERM', '<code>docker stop</code> always waits 10 s and then kills the app, which never sees SIGTERM. What is the likely cause?',
    ['Shell-form CMD runs your app under /bin/sh as PID 1, which does not forward signals — use exec form', 'The image is too large', 'EXPOSE is missing', 'Volumes block signals'], 0,
    'CMD python app.py becomes /bin/sh -c "python app.py". Use CMD ["python","app.py"] (or an init like tini) so the app is PID 1 and receives SIGTERM.',
    `FROM python:3.12-slim
COPY . /app
CMD python /app/app.py`);
  M('docker', 'Medium', '.dockerignore', 'What does <code>.dockerignore</code> do?',
    ['Silences Dockerfile lint warnings', 'Excludes files from the build context (faster builds, no .git/.env/secrets in the image)', 'Hides containers from docker ps', 'Skips cached layers'], 1,
    'The whole context is sent to the builder. Excluding node_modules, .git, and .env speeds builds and avoids leaking secrets.');

  /* ============================== Backend ============================== */

  C({
    id: 'be-rate-limit', cat: 'backend', diff: 'Medium', title: 'Sliding-Window Rate Limiter', tags: ['Backend', 'Interview'], fn: 'rate_limit',
    prompt: `<p>Requests arrive at non-decreasing integer <code>timestamps</code>. Allow a request if fewer than <code>limit</code> <b>allowed</b> requests happened in the window <code>(t − window, t]</code>. Return a list of booleans.</p>
${ex('timestamps = [1,1,2,3,4,10], limit = 2, window = 3', '[True, True, False, False, True, True]')}`,
    hints: ['Keep a deque of allowed timestamps; evict from the left while q[0] ≤ t − window.'],
    starter: `def rate_limit(timestamps: list[int], limit: int, window: int) -> list[bool]:
    pass
`,
    solution: `def rate_limit(timestamps, limit, window):
    from collections import deque
    q = deque()
    out = []
    for t in timestamps:
        while q and q[0] <= t - window:
            q.popleft()
        if len(q) < limit:
            q.append(t)
            out.append(True)
        else:
            out.append(False)
    return out
`,
    gen: `def gen(n, rnd):
    t = 0
    ts = []
    for _ in range(n):
        t += rnd.randint(0, 3)
        ts.append(t)
    if n < 50:
        return [ts, rnd.randint(1, 4), rnd.randint(1, 8)]
    return [ts, max(1, n // 4), max(1, n // 2)]
`,
    examples: [[[1, 1, 2, 3, 4, 10], 2, 3], [[5, 5, 5], 1, 1]],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 15 },
  });

  C({
    id: 'be-lru', cat: 'backend', diff: 'Medium', title: 'LRU Cache', tags: ['Backend', 'LeetCode'], fn: 'lru_cache_ops',
    prompt: `<p>Simulate an LRU cache with the given <code>capacity</code>. <code>ops</code> holds <code>["put", key, value]</code> or <code>["get", key]</code>. A <code>get</code> or <code>put</code> marks the key as most recently used; when full, a <code>put</code> of a new key evicts the least recently used one. Return the results of the <code>get</code>s in order (<code>-1</code> if missing). Every op must be O(1).</p>
${ex('capacity = 2, ops = [["put",1,1],["put",2,2],["get",1],["put",3,3],["get",2],["put",4,4],["get",1],["get",3],["get",4]]', '[1, -1, -1, 3, 4]')}`,
    hints: ['collections.OrderedDict has move_to_end and popitem(last=False). Interviewers may ask for a hashmap + doubly linked list.'],
    starter: `def lru_cache_ops(capacity: int, ops: list[list]) -> list[int]:
    pass
`,
    solution: `def lru_cache_ops(capacity, ops):
    from collections import OrderedDict
    cache = OrderedDict()
    out = []
    for op in ops:
        if op[0] == "get":
            k = op[1]
            if k in cache:
                cache.move_to_end(k)
                out.append(cache[k])
            else:
                out.append(-1)
        else:
            _, k, v = op
            if k in cache:
                cache.move_to_end(k)
            cache[k] = v
            if len(cache) > capacity:
                cache.popitem(last=False)
    return out
`,
    gen: `def gen(n, rnd):
    cap = rnd.randint(1, 3) if n < 50 else max(1, n // 4)
    keyspace = max(2, cap * 2)
    ops = []
    for _ in range(n):
        k = rnd.randrange(keyspace)
        if rnd.random() < 0.5:
            ops.append(["get", k])
        else:
            ops.append(["put", k, rnd.randint(0, 99)])
    return [cap, ops]
`,
    examples: [[2, [['put', 1, 1], ['put', 2, 2], ['get', 1], ['put', 3, 3], ['get', 2], ['put', 4, 4], ['get', 1], ['get', 3], ['get', 4]]]],
    complexity: { expected: 'O(n)', slope: 1, start: 256, max: 1 << 15 },
  });

  M('backend', 'Easy', 'Idempotency', 'Which HTTP method is <b>not</b> idempotent by specification?',
    ['GET', 'PUT', 'DELETE', 'POST'], 3,
    'Repeating PUT/DELETE leaves the same server state. Repeating POST can create duplicates, which is why payment APIs use idempotency keys.');
  M('backend', 'Easy', '401 vs 403', 'Which pairing is correct?',
    ['401 = logged in but not allowed; 403 = not logged in', '401 = missing or invalid authentication; 403 = authenticated but lacks permission', 'They are interchangeable', '403 is for rate limiting'], 1,
    '401 Unauthorized really means "unauthenticated". 403 Forbidden means "I know who you are and you can\'t do this". Rate limits use 429.');
  M('backend', 'Medium', 'N+1 queries', 'Listing 100 posts runs 1 query for the posts and 100 more for their authors. Fix?',
    ['Add read replicas', 'Eager-load with a JOIN / select_related / prefetch_related', 'Increase the DB timeout', 'Cache each author forever'], 1,
    'The ORM lazily loads each relation. Fetch authors in one JOIN or one IN (…) query.');
  M('backend', 'Medium', 'Deep pagination', '<code>OFFSET 500000 LIMIT 20</code> is slow on a big table. What scales better?',
    ['Bigger page sizes', 'Keyset/cursor pagination: WHERE id > :last_id ORDER BY id LIMIT 20', 'Random sampling', 'SELECT * and slice in the app'], 1,
    'OFFSET still scans and discards every skipped row. A cursor seeks straight to the next page through the index.');
  M('backend', 'Medium', 'JWT trade-off', 'What is the biggest drawback of long-lived, stateless JWT access tokens?',
    ['They are too large to send', 'They are hard to revoke before expiry without a denylist (use short TTLs + refresh tokens)', 'They cannot carry claims', 'They require sticky sessions'], 1,
    'Servers validate signatures without a lookup, so a stolen token works until it expires.');
  M('backend', 'Medium', 'Cache-aside', 'In the cache-aside pattern, what does the app do on a cache miss?',
    ['Return 404', 'Read from the DB, then populate the cache (with a TTL)', 'Write to the cache only', 'Lock the table'], 1,
    'The app owns the cache logic. On writes, update the DB and then invalidate the key to avoid serving stale data.');
  M('backend', 'Hard', 'Double charges', 'A client times out and retries <code>POST /payments</code>. How do you prevent charging twice?',
    ['Switch to GET', 'An Idempotency-Key header: store the key and its result, and return the stored result on retries', 'A longer timeout', 'Retry at most twice'], 1,
    'The first request records (key → response) atomically. Duplicates get the saved response instead of running again.');
  M('backend', 'Medium', 'CORS', 'Who enforces CORS?',
    ['The server firewall', 'The browser, based on response headers like Access-Control-Allow-Origin', 'DNS', 'The database'], 1,
    "CORS is a browser protection. curl and server-to-server calls ignore it. The server opts in through headers (and preflight responses).");
  M('backend', 'Medium', 'When asyncio helps', 'Python <code>asyncio</code> helps most with…',
    ['CPU-heavy number crunching', 'Many concurrent I/O-bound operations (HTTP and DB calls)', 'Making one request faster than the network allows', 'Bypassing the GIL for CPU work'], 1,
    'The event loop overlaps waiting time. For CPU-bound work, use multiprocessing or native extensions.');

  /* ============================== CI/CD ============================== */

  C({
    id: 'cicd-semver-compare', cat: 'cicd', diff: 'Easy', title: 'Compare Versions', tags: ['CI/CD', 'Coding Round'], fn: 'compare_versions',
    prompt: `<p>Compare dotted version strings numerically. Return <code>1</code> if <code>a &gt; b</code>, <code>-1</code> if <code>a &lt; b</code>, else <code>0</code>. Missing parts count as 0, so <code>"1.0" == "1.0.0"</code>.</p>
${ex('a = "1.2.10", b = "1.2.9"', '1', 'Compare numbers, not strings: 10 > 9.')}`,
    starter: `def compare_versions(a: str, b: str) -> int:
    pass
`,
    solution: `def compare_versions(a, b):
    pa = [int(x) for x in a.split(".")]
    pb = [int(x) for x in b.split(".")]
    n = max(len(pa), len(pb))
    pa += [0] * (n - len(pa))
    pb += [0] * (n - len(pb))
    return (pa > pb) - (pa < pb)
`,
    gen: `def gen(n, rnd):
    def v():
        return ".".join(str(rnd.randint(0, 12)) for _ in range(rnd.randint(1, 4)))
    a = v()
    b = a if rnd.random() < 0.2 else v()
    return [a, b]
`,
    hidden: 30,
    examples: [['1.2.10', '1.2.9'], ['1.0', '1.0.0'], ['0.9', '1.0']],
  });

  C({
    id: 'cicd-next-version', cat: 'cicd', diff: 'Medium', title: 'Semantic Release Bump', tags: ['CI/CD', 'Interview'], fn: 'next_version',
    prompt: `<p>Your release pipeline computes the next version from Conventional Commit messages since <code>current</code> (<code>"MAJOR.MINOR.PATCH"</code>):</p>
<ul><li><b>major</b> if any message contains <code>BREAKING CHANGE</code>, or its type part (before the first <code>:</code>) ends with <code>!</code> — e.g. <code>feat(api)!: …</code></li>
<li>otherwise <b>minor</b> if any type starts with <code>feat</code></li>
<li>otherwise <b>patch</b> if any type starts with <code>fix</code></li>
<li>otherwise unchanged. A bump resets the lower parts to 0.</li></ul>
${ex('current = "1.4.2", commits = ["feat(api): add search", "fix: typo"]', '"1.5.0"')}`,
    starter: `def next_version(current: str, commits: list[str]) -> str:
    pass
`,
    solution: `def next_version(current, commits):
    major, minor, patch = (int(x) for x in current.split("."))
    bump = None
    for c in commits:
        head = c.split(":", 1)[0]
        if "BREAKING CHANGE" in c or head.endswith("!"):
            bump = "major"
            break
        if head.startswith("feat"):
            bump = "minor"
        elif head.startswith("fix") and bump is None:
            bump = "patch"
    if bump == "major":
        return "%d.0.0" % (major + 1)
    if bump == "minor":
        return "%d.%d.0" % (major, minor + 1)
    if bump == "patch":
        return "%d.%d.%d" % (major, minor, patch + 1)
    return current
`,
    gen: `def gen(n, rnd):
    types = ["feat", "fix", "chore", "docs", "refactor", "test", "perf"]
    commits = []
    for _ in range(rnd.randint(0, 5)):
        t = rnd.choice(types)
        if rnd.random() < 0.3:
            t += "(" + rnd.choice(["api", "ui", "db"]) + ")"
        if rnd.random() < 0.08:
            t += "!"
        msg = t + ": " + rnd.choice(["update deps", "add endpoint", "fix typo", "speed up query"])
        if rnd.random() < 0.05:
            msg += " BREAKING CHANGE: removed v1"
        commits.append(msg)
    cur = "%d.%d.%d" % (rnd.randint(0, 3), rnd.randint(0, 12), rnd.randint(0, 20))
    return [cur, commits]
`,
    hidden: 30,
    examples: [['1.4.2', ['fix: null check', 'docs: readme']], ['1.4.2', ['feat(api): add search', 'fix: typo']], ['1.4.2', ['feat!: drop python 3.8']], ['0.3.0', ['chore: bump deps']]],
  });

  M('cicd', 'Easy', 'What CI means', 'Continuous Integration primarily means…',
    ['Deploying to production on every commit', 'Merging to a shared branch often, with an automated build and tests on every change', 'Weekly release trains', 'Manual QA sign-off'], 1,
    'CI catches integration problems early. Continuous Delivery/Deployment extends this to releasing.');
  M('cicd', 'Medium', 'Canary vs blue-green', 'Which is correct?',
    ['Canary sends a small % of traffic to the new version first; blue-green switches all traffic between two full environments', 'They are the same', 'Blue-green is gradual by definition', 'Canary requires two databases'], 0,
    'Canary limits the blast radius by watching metrics as traffic increases. Blue-green gives an instant switch and instant rollback.');
  M('cicd', 'Medium', 'Build once, deploy many', 'Why promote one artifact through every environment?',
    ['It saves disk space', 'The exact binary/image you tested is what runs in prod; only config differs per env', 'It makes git faster', 'It skips the need for tests'], 1,
    'Rebuilding per environment can pull different dependencies. Tag images by commit SHA and promote that same image.');
  M('cicd', 'Easy', 'Secrets in pipelines', 'Where should an API key used by the pipeline live?',
    ['Committed .env file', 'CI secret store / vault, injected as masked env vars at runtime', 'Dockerfile ENV', 'Printed in logs for debugging'], 1,
    'Anything committed lives in git history forever. Rotate a key immediately if it leaks.');
  M('cicd', 'Medium', 'Fail fast', 'Which stage order gives the fastest feedback?',
    ['Deploy → test → lint', 'Lint & unit tests → build → integration tests → deploy', 'Integration tests first', 'Order does not matter'], 1,
    'Cheap, fast checks first, so most failures show up in seconds rather than after a 20-minute build.');
  M('cicd', 'Medium', 'Job dependencies', 'In GitHub Actions, which key (the blank) makes <code>deploy</code> wait for <code>test</code>?',
    ['after', 'needs', 'depends_on', 'requires'], 1,
    '`needs: test` (or a list) creates the dependency edge. Jobs run in parallel by default.',
    `jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pytest
  deploy:
    runs-on: ubuntu-latest
    ______: test
    steps:
      - run: ./deploy.sh`);
  M('cicd', 'Hard', 'Shipping unfinished work', 'With trunk-based development, how do you merge an unfinished feature into <code>main</code> safely?',
    ['Long-lived feature branches', 'Feature flags (dark launch) so the code ships turned off', 'Skip CI for that PR', 'A manual hotfix branch'], 1,
    'Flags separate deploy from release and also enable gradual rollouts and kill switches.');
  M('cicd', 'Medium', 'Faster pipelines', 'Which change speeds up a CI pipeline without lowering quality?',
    ['Cache dependencies keyed on the lockfile hash', 'Disable the tests', 'Use bigger base images', 'Run every job serially'], 0,
    'The cache is reused until the lockfile changes. Parallelising independent jobs and test sharding help too.');

  /* ============================== System design ============================== */

  M('design', 'Medium', 'CAP theorem', 'During a network partition, a distributed data store must choose between…',
    ['Consistency and availability', 'Latency and throughput', 'Partitioning and replication', 'Caching and indexing'], 0,
    'With P given, you either reject requests (CP) or serve possibly stale data (AP). PACELC adds: Else, Latency vs Consistency.');
  M('design', 'Medium', 'Consistent hashing', 'What is the key benefit of consistent hashing?',
    ['Perfectly even load always', 'Adding or removing a node remaps only about 1/N of the keys', 'No hash collisions', 'It encrypts the keys'], 1,
    'With hash(key) % N, changing N remaps almost everything. A hash ring (with virtual nodes) only moves the neighbouring arc.');
  M('design', 'Easy', 'Horizontal scaling', 'To scale web servers horizontally behind a load balancer, the servers should be…',
    ['Stateful, with sessions in local memory', 'Stateless, with session state in a shared store or signed cookies', 'Single-threaded', 'On one machine'], 1,
    'Any instance can then serve any request, so you add or remove instances freely.');
  M('design', 'Medium', 'L4 vs L7', 'Which is true?',
    ['An L7 load balancer can route on HTTP path/headers; L4 only sees IP and port', 'L4 understands cookies', 'They are identical', 'L7 is always faster'], 0,
    'L7 enables path-based routing, header-based canaries, and TLS termination. L4 is cheaper and protocol-agnostic.');
  M('design', 'Medium', 'Why a queue', 'Why put a message queue between an upload service and a video encoder?',
    ['To reduce disk usage', 'To decouple them, absorb traffic bursts, and retry failed jobs asynchronously', 'To make encoding synchronous', 'To avoid authentication'], 1,
    'Producers keep accepting uploads while consumers scale with the queue depth. Dead-letter queues capture poison messages.');
  M('design', 'Hard', 'Bad shard key', 'Which is a <b>bad</b> shard key for a high-write chat messages table?',
    ['hash(conversation_id)', 'created_at timestamp (all new writes hit the newest shard)', 'hash(user_id)', 'hash(message_id)'], 1,
    'Monotonic keys create a hot shard. conversation_id also keeps each conversation\'s messages together for reads.');
  M('design', 'Medium', 'URL shortener IDs', 'Best way to generate short codes for a URL shortener at scale?',
    ['MD5 of the URL truncated, ignoring collisions', 'A unique 64-bit ID (counter ranges / Snowflake) encoded in base62', 'Random 3-character strings', 'Store the full URL as the code'], 1,
    '7 base62 chars ≈ 3.5 trillion codes. Pre-allocated ID ranges per server avoid coordination on every request.');
  M('design', 'Easy', 'CDN', 'What does a CDN mainly do?',
    ['Caches static and edge content close to users to cut latency and origin load', 'Replaces the database', 'Encrypts the database', 'Load-balances DB writes'], 0,
    'Edge points of presence serve cached assets and can also terminate TLS and absorb DDoS traffic.');
  M('design', 'Hard', 'Back-of-envelope', '100M daily active users each make 10 requests per day. Average QPS is about…',
    ['1,000', '12,000', '120,000', '1.2 million'], 1,
    '10⁹ requests ÷ 86,400 s ≈ 11.6k QPS average. Plan peak capacity at 2–5× that.');

  /* ============================== Databases ============================== */

  const EMP_SCHEMA = `CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT, salary INTEGER, dept_id INTEGER REFERENCES departments(id));
`;
  const EMP_A = EMP_SCHEMA + `INSERT INTO departments VALUES (1,'Engineering'),(2,'Sales'),(3,'HR');
INSERT INTO employees VALUES (1,'Asha',120000,1),(2,'Ben',95000,1),(3,'Chen',120000,1),(4,'Dev',70000,2),(5,'Ema',82000,2),(6,'Farah',60000,3),(7,'Gus',95000,1);
`;
  const EMP_B = EMP_SCHEMA + `INSERT INTO departments VALUES (1,'Platform'),(2,'Support'),(3,'Design'),(4,'Legal');
INSERT INTO employees VALUES (1,'Ivy',50000,2),(2,'Jon',50000,2),(3,'Kai',150000,1),(4,'Lea',99000,3),(5,'Max',99000,3),(6,'Noor',87000,1);
`;
  const EMP_C = EMP_SCHEMA + `INSERT INTO departments VALUES (1,'Solo');
INSERT INTO employees VALUES (1,'Zed',40000,1);
`;
  const EMP_DOC = `<pre class="schema">departments(id, name)
employees(id, name, salary, dept_id → departments.id)

-- sample: employees
(1,'Asha',120000,1) (2,'Ben',95000,1) (3,'Chen',120000,1)
(4,'Dev',70000,2)   (5,'Ema',82000,2) (6,'Farah',60000,3) (7,'Gus',95000,1)
-- departments: (1,'Engineering') (2,'Sales') (3,'HR')</pre>`;

  const ORD_SCHEMA = `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id), amount REAL, order_date TEXT);
`;
  const ORD_A = ORD_SCHEMA + `INSERT INTO customers VALUES (1,'Aarav','Pune'),(2,'Bella','Delhi'),(3,'Carlos','Mumbai'),(4,'Diya','Pune');
INSERT INTO orders VALUES (1,1,250.0,'2026-01-03'),(2,1,120.5,'2026-01-03'),(3,3,99.9,'2026-01-04'),(4,1,40.0,'2026-01-05'),(5,3,300.0,'2026-01-05');
`;
  const ORD_B = ORD_SCHEMA + `INSERT INTO customers VALUES (1,'Eli','Goa'),(2,'Fay','Agra'),(3,'Gio','Kochi');
INSERT INTO orders VALUES (1,2,10.0,'2026-02-01'),(2,2,15.0,'2026-02-03'),(3,2,5.5,'2026-02-03');
`;
  const ORD_DOC = `<pre class="schema">customers(id, name, city)
orders(id, customer_id → customers.id, amount, order_date 'YYYY-MM-DD')

-- sample: customers
(1,'Aarav','Pune') (2,'Bella','Delhi') (3,'Carlos','Mumbai') (4,'Diya','Pune')
-- sample: orders
(1,1,250.0,'2026-01-03') (2,1,120.5,'2026-01-03') (3,3,99.9,'2026-01-04')
(4,1,40.0,'2026-01-05')  (5,3,300.0,'2026-01-05')</pre>`;

  SQL({
    id: 'sql-second-salary', diff: 'Easy', title: 'Second Highest Salary',
    prompt: `<p>Return the second highest <b>distinct</b> salary as a single column <code>SecondHighestSalary</code>. If there isn't one, return a single row containing <code>NULL</code>.</p>${EMP_DOC}`,
    starter: `-- SQLite\nSELECT\n`,
    solution: `SELECT (SELECT DISTINCT salary FROM employees ORDER BY salary DESC LIMIT 1 OFFSET 1) AS SecondHighestSalary;`,
    datasets: [EMP_A, EMP_B, EMP_C], ordered: true,
    hints: ['Wrapping the query in a scalar subquery turns "no rows" into NULL.'],
  });
  SQL({
    id: 'sql-dept-avg', diff: 'Medium', title: 'Average Salary by Department',
    prompt: `<p>For every department that has employees, return <code>name</code> and <code>avg_salary</code> (rounded to 2 decimals), ordered by <code>avg_salary</code> descending, then name ascending.</p>${EMP_DOC}`,
    starter: `-- SQLite\nSELECT\n`,
    solution: `SELECT d.name, ROUND(AVG(e.salary), 2) AS avg_salary
FROM departments d JOIN employees e ON e.dept_id = d.id
GROUP BY d.id, d.name
ORDER BY avg_salary DESC, d.name ASC;`,
    datasets: [EMP_A, EMP_B], ordered: true,
  });
  SQL({
    id: 'sql-top-per-dept', diff: 'Hard', title: 'Top Earner(s) per Department',
    prompt: `<p>Return the highest-paid employee(s) of every department — include all ties — as <code>department, employee, salary</code>. Any row order.</p>${EMP_DOC}`,
    starter: `-- SQLite (window functions are supported)\nSELECT\n`,
    solution: `SELECT d.name AS department, e.name AS employee, e.salary
FROM employees e JOIN departments d ON d.id = e.dept_id
WHERE e.salary = (SELECT MAX(salary) FROM employees WHERE dept_id = e.dept_id);`,
    datasets: [EMP_A, EMP_B], ordered: false,
    hints: ['Either a correlated MAX subquery, or RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) = 1.'],
  });
  SQL({
    id: 'sql-no-orders', diff: 'Easy', title: 'Customers Who Never Ordered',
    prompt: `<p>Return the <code>name</code> of every customer with no orders. Any row order.</p>${ORD_DOC}`,
    starter: `-- SQLite\nSELECT\n`,
    solution: `SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;`,
    datasets: [ORD_A, ORD_B], ordered: false,
    hints: ['LEFT JOIN keeps unmatched customers with NULL order columns. NOT EXISTS works too.'],
  });
  SQL({
    id: 'sql-running-total', diff: 'Medium', title: 'Daily Revenue Running Total',
    prompt: `<p>For each <code>order_date</code>, return <code>order_date, daily_total, running_total</code>, where <code>running_total</code> is the cumulative revenue up to and including that date. Order by date.</p>${ORD_DOC}`,
    starter: `-- SQLite (window functions are supported)\nSELECT\n`,
    solution: `SELECT order_date, SUM(amount) AS daily_total,
       SUM(SUM(amount)) OVER (ORDER BY order_date) AS running_total
FROM orders GROUP BY order_date ORDER BY order_date;`,
    datasets: [ORD_A, ORD_B], ordered: true,
    hints: ['Aggregate per day with GROUP BY, then apply SUM(...) OVER (ORDER BY order_date).'],
  });

  M('db', 'Medium', 'Index trade-off', 'What happens when you add many indexes to a write-heavy table?',
    ['Writes get faster', 'Matching reads get faster, but every INSERT/UPDATE/DELETE must maintain each index, and they use storage', 'Nothing changes', 'You no longer need a primary key'], 1,
    'Index only what your queries filter, join, or sort on. Check with EXPLAIN.');
  M('db', 'Medium', 'Composite index', 'With an index on <code>(country, city)</code>, which query can use it efficiently?',
    ['WHERE city = ?', 'WHERE country = ? AND city = ?', "WHERE city LIKE '%pur'", 'ORDER BY city'], 1,
    'Leftmost-prefix rule: the B-tree is sorted by country first, so a filter on city alone cannot seek into it.');
  M('db', 'Easy', 'WHERE vs HAVING', 'Which is correct?',
    ['WHERE filters rows before grouping; HAVING filters groups after aggregation', 'They are identical', 'HAVING runs before GROUP BY', 'WHERE can filter on COUNT(*)'], 0,
    'Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.');
  M('db', 'Medium', 'Phantom reads', 'Per the SQL standard, which isolation level is required to prevent phantom reads?',
    ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'], 3,
    'Phantoms are new rows matching a re-run range query. (Some engines, such as Postgres and MySQL InnoDB, also block them at Repeatable Read.)');
  M('db', 'Easy', 'Atomicity', 'The "A" in ACID guarantees…',
    ['All statements in a transaction commit, or none do', 'Data is encrypted at rest', 'Reads are fast', 'Transactions run one at a time'], 0,
    'A failure midway rolls everything back. Durability (D) is what keeps committed data through crashes.');
  M('db', 'Easy', 'LEFT JOIN', '<code>customers LEFT JOIN orders</code>: do customers with no orders appear?',
    ['No', 'Yes, with NULLs in the order columns', 'Only if indexed', 'Yes, duplicated'], 1,
    'This is the classic anti-join: LEFT JOIN … WHERE o.id IS NULL. Try it in the "Customers Who Never Ordered" SQL question.');
  M('db', 'Medium', 'Choosing a document store', 'What is the strongest reason to pick a document database like MongoDB?',
    ['You need complex multi-table joins and a strict schema', 'Flexible, evolving schemas where data is read and written as whole aggregates', 'You need foreign keys', 'You need ANSI SQL'], 1,
    'Model documents around your access patterns. Relational databases shine for many-to-many relationships and ad-hoc queries.');
  M('db', 'Hard', 'Avoiding deadlocks', 'What is a common way to reduce deadlocks?',
    ['Acquire locks in a consistent order and keep transactions short', 'Index every column', 'Disable transactions', 'Use Serializable everywhere'], 0,
    'Deadlocks need a cycle of waits. A global lock order prevents cycles. Still, catch the deadlock error and retry.');
  M('db', 'Medium', 'Third normal form', 'Moving from 2NF to 3NF removes…',
    ['All joins', 'Transitive dependencies (non-key → non-key)', 'Primary keys', 'Indexes'], 1,
    'Example: employees(dept_id, dept_name) — dept_name depends on dept_id, not on the employee key, so move it to departments.');

  /* ============================== DevOps ============================== */

  C({
    id: 'devops-log-errors', cat: 'devops', diff: 'Easy', title: 'Error Summary from Logs', tags: ['DevOps', 'Coding Round'], fn: 'error_summary',
    prompt: `<p>Each log line looks like <code>&lt;timestamp&gt; &lt;LEVEL&gt; &lt;service&gt; &lt;message…&gt;</code>. Count the <code>ERROR</code> lines per service and return <code>[[service, count], …]</code>, sorted by count descending, then service name. Ignore malformed lines (fewer than 3 fields).</p>
${ex('lines = ["2026-11-28T10:00:01Z ERROR api timeout", "2026-11-28T10:00:02Z INFO api ok", "2026-11-28T10:00:03Z ERROR db conn refused", "2026-11-28T10:00:04Z ERROR api 502", "bad line"]', '[["api", 2], ["db", 1]]')}`,
    starter: `def error_summary(lines: list[str]) -> list[list]:
    pass
`,
    solution: `def error_summary(lines):
    counts = {}
    for line in lines:
        parts = line.split()
        if len(parts) >= 3 and parts[1] == "ERROR":
            counts[parts[2]] = counts.get(parts[2], 0) + 1
    return [[s, c] for s, c in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]
`,
    gen: `def gen(n, rnd):
    svcs = ["auth", "api", "payments", "db", "cache", "worker"]
    levels = ["INFO", "INFO", "WARN", "ERROR", "DEBUG"]
    lines = []
    for i in range(n):
        if rnd.random() < 0.05:
            lines.append("garbage")
            continue
        lines.append("2026-11-28T10:%02d:%02dZ %s %s request failed id=%d" % (i % 60, (i * 7) % 60, rnd.choice(levels), rnd.choice(svcs), i))
    return [lines]
`,
    examples: [[['2026-11-28T10:00:01Z ERROR api timeout', '2026-11-28T10:00:02Z INFO api ok', '2026-11-28T10:00:03Z ERROR db conn refused', '2026-11-28T10:00:04Z ERROR api 502', 'bad line']]],
    complexity: { expected: 'O(n)', slope: 1, start: 512, max: 1 << 16 },
  });

  M('devops', 'Medium', 'Liveness vs readiness', 'In Kubernetes, which statement is correct?',
    ['A failing readiness probe removes the pod from Service endpoints; a failing liveness probe restarts the container', 'They are the same', 'Liveness controls traffic routing', 'Readiness restarts the pod'], 0,
    "Don't point liveness at downstream dependencies — a DB blip would restart every pod. Use startupProbe for slow boots.");
  M('devops', 'Medium', 'Terraform state', 'Why keep Terraform state in a remote backend with locking?',
    ['Faster applies', 'The team shares one source of truth, and concurrent applies cannot corrupt it', 'It encrypts your cloud', "It isn't needed"], 1,
    'State maps config to real resources. Typical setups: S3 + DynamoDB lock, GCS, or Terraform Cloud. State can hold secrets, so restrict access.');
  M('devops', 'Easy', 'Observability', 'What are the "three pillars" of observability?',
    ['Logs, metrics, traces', 'CPU, RAM, disk', 'Dev, staging, prod', 'Git, Docker, Kubernetes'], 0,
    'Metrics tell you that something is wrong, traces show where, and logs explain why. OpenTelemetry standardises all three.');
  M('devops', 'Medium', 'Error budget', 'A 99.9% monthly availability SLO allows roughly how much downtime per 30 days?',
    ['~4.3 minutes', '~43 minutes', '~7.2 hours', '~1 day'], 1,
    '30 × 24 × 60 = 43,200 min, and 0.1% of that ≈ 43 min. 99.99% ≈ 4.3 min.');
  M('devops', 'Easy', 'Who owns the port?', 'Linux: how do you find which process is listening on port 8080?',
    ['ss -ltnp | grep 8080   (or lsof -i :8080)', 'ps aux --port 8080', 'netstat -r', 'kill 8080'], 0,
    'ss replaces netstat: -l listening, -t TCP, -n numeric, -p process. lsof -i :8080 also works on macOS.');
  M('devops', 'Medium', 'chmod 754', 'What permissions does <code>chmod 754 deploy.sh</code> set?',
    ['owner rwx, group r-x, others r--', 'owner rw-, group r-x, others r--', 'everyone rwx', 'owner r--, group r-x, others rwx'], 0,
    'r=4, w=2, x=1 → 7=rwx, 5=r-x, 4=r--.');
  M('devops', 'Easy', 'What is a Pod', 'In Kubernetes, a Pod is…',
    ['The smallest deployable unit: one or more containers sharing network namespace and volumes', 'A physical node', 'A whole cluster', 'A container image'], 0,
    'Pods are ephemeral. Deployments and ReplicaSets keep the desired number of them running.');
  M('devops', 'Hard', 'HPA not scaling', 'The HorizontalPodAutoscaler does not scale under heavy load, and the pods have no CPU <code>requests</code> set. Why?',
    ['HPA computes CPU utilisation as a % of requests, so without requests it has nothing to compare against', 'HPA only scales on memory', 'It needs a NodePort Service', 'Load is irrelevant to HPA'], 0,
    'Set resources.requests.cpu, and make sure metrics-server is installed.');
  M('devops', 'Medium', 'Immutable infrastructure', 'Immutable infrastructure means…',
    ['Patching servers in place over SSH', 'Replacing servers/images with new versions instead of modifying running ones', 'Never deploying', 'Servers that cannot restart'], 1,
    'Bake a new image (AMI/container), roll it out, and destroy the old ones. This prevents configuration drift and makes rollbacks easy.');

  window.PREP_CATEGORIES = CATEGORIES;
  window.PREP_QUESTIONS = Q;
})();
