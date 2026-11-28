/* InterviewGym — DSA chapters: every chapter has Easy, Mid-level and Advanced questions.
 * Loaded after questions.js. Adds chapter metadata, tags existing DSA questions with
 * their chapter + space complexity, and adds new chapter questions.
 */
(function () {
  'use strict';

  const CATS = window.PREP_CATEGORIES;
  const Q = window.PREP_QUESTIONS;
  const dsa = CATS.find((c) => c.id === 'dsa');

  dsa.chapters = [
    { id: 'basics', name: 'Python Basics', icon: '🐍' },
    { id: 'arrays', name: 'Arrays & Hashing', icon: '🧮' },
    { id: 'twoptr', name: 'Two Pointers & Sliding Window', icon: '👉' },
    { id: 'strings', name: 'Strings', icon: '🔤' },
    { id: 'stack', name: 'Stack & Queue', icon: '📚' },
    { id: 'bsearch', name: 'Binary Search', icon: '🔍' },
    { id: 'linked', name: 'Linked List', icon: '🔗' },
    { id: 'trees', name: 'Trees', icon: '🌳' },
    { id: 'heaps', name: 'Heaps / Priority Queue', icon: '⛰️' },
    { id: 'graphs', name: 'Graphs', icon: '🕸️' },
    { id: 'dp', name: 'Dynamic Programming', icon: '🧠' },
    { id: 'greedy', name: 'Greedy & Intervals', icon: '🎯' },
    { id: 'backtrack', name: 'Recursion & Backtracking', icon: '🌀' },
    { id: 'sorting', name: 'Sorting', icon: '📊' },
    { id: 'bits', name: 'Math & Bit Manipulation', icon: '🔢' },
  ];
  dsa.blurb = `${dsa.chapters.length} chapters · Easy → Advanced`;

  /* ---------- chapter + space complexity for existing DSA questions ---------- */
  const EXISTING = {
    'dsa-fizzbuzz': ['basics', 'O(1) extra'],
    'dsa-reverse-words': ['strings', 'O(n)'],
    'dsa-two-sum': ['arrays', 'O(n)'],
    'dsa-valid-parens': ['stack', 'O(n)'],
    'dsa-palindrome': ['twoptr', 'O(1) with two pointers'],
    'dsa-binary-search': ['bsearch', 'O(1)'],
    'dsa-missing-number': ['arrays', 'O(1)'],
    'dsa-stock': ['greedy', 'O(1)'],
    'dsa-first-unique': ['strings', 'O(1) — at most 26 letters'],
    'dsa-climb-stairs': ['dp', 'O(1)'],
    'dsa-max-subarray': ['greedy', 'O(1)'],
    'dsa-longest-substring': ['twoptr', 'O(min(n, alphabet))'],
    'dsa-group-anagrams': ['arrays', 'O(n · k)'],
    'dsa-top-k': ['arrays', 'O(n)'],
    'dsa-product-except-self': ['arrays', 'O(1) extra'],
    'dsa-kth-largest': ['heaps', 'O(k)'],
    'dsa-3sum': ['twoptr', 'O(1) extra'],
    'dsa-num-islands': ['graphs', 'O(rows · cols)'],
    'dsa-merge-intervals': ['greedy', 'O(n)'],
    'dsa-coin-change': ['dp', 'O(amount)'],
    'dsa-course-schedule': ['graphs', 'O(V + E)'],
    'dsa-lis': ['dp', 'O(n)'],
    'dsa-trap': ['twoptr', 'O(1)'],
    'dsa-median-two': ['bsearch', 'O(1)'],
    'dsa-edit-distance': ['dp', 'O(min(m, n))'],
    'dsa-dijkstra': ['graphs', 'O(V + E)'],
    'dsa-mcq-1': ['arrays'], 'dsa-mcq-2': ['basics'], 'dsa-mcq-3': ['basics'], 'dsa-mcq-4': ['stack'],
    'dsa-mcq-5': ['heaps'], 'dsa-mcq-6': ['sorting'], 'dsa-mcq-7': ['graphs'], 'dsa-mcq-8': ['sorting'],
    'dsa-mcq-9': ['basics'], 'dsa-mcq-10': ['basics'],
  };
  for (const q of Q) {
    const m = EXISTING[q.id];
    if (!m) continue;
    q.topic = m[0];
    if (m[1] && q.complexity) q.complexity.space = m[1];
  }

  /* ---------- helpers ---------- */
  const h = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ex = (input, output, note) =>
    `<div class="ex"><div><span>Input</span><code>${h(input)}</code></div><div><span>Output</span><code>${h(output)}</code></div>${note ? `<div class="ex-note">${note}</div>` : ''}</div>`;
  const C = (o) => Q.push(Object.assign({ type: 'code', cat: 'dsa', hidden: 25, compare: 'exact' }, o));
  let mcqN = Q.filter((q) => q.cat === 'dsa' && q.type === 'mcq').length;
  const M = (topic, diff, title, q, options, answer, explain, code) => {
    mcqN += 1;
    Q.push({ id: `dsa-mcq-${mcqN}`, type: 'mcq', cat: 'dsa', topic, diff, title, q, options, answer, explain,
      code: code || null, tags: ['Interview', 'Complexity'] });
  };
  const LL_NOTE = `<p class="muted" style="font-size:13.5px">Linked lists use <code>ListNode(val, next)</code>, which is already defined for you. Examples show lists as Python lists for readability.</p>`;
  const TREE_NOTE = `<p class="muted" style="font-size:13.5px">Trees use <code>TreeNode(val, left, right)</code>, which is already defined for you. Examples use LeetCode level-order notation, where <code>None</code> marks a missing child.</p>`;
  const LL_STARTER = `# class ListNode:
#     def __init__(self, val=0, next=None):
#         self.val = val
#         self.next = next
`;
  const TREE_STARTER = `# class TreeNode:
#     def __init__(self, val=0, left=None, right=None):
#         self.val = val
#         self.left = left
#         self.right = right
`;
  // random binary tree (random BST shape, expected depth O(log n)) in level-order notation
  const treeGen = (minN) => `def gen(n, rnd):
    from collections import deque
    n = max(n, ${minN})
    keys = rnd.sample(range(10 * n + 10), n)
    root = None
    left = {}
    right = {}
    for k in keys:
        if root is None:
            root = k
            continue
        cur = root
        while True:
            side = left if k < cur else right
            if cur in side:
                cur = side[cur]
            else:
                side[cur] = k
                break
    out = []
    q = deque([root]) if root is not None else deque()
    while q:
        x = q.popleft()
        if x is None:
            out.append(None)
            continue
        out.append(rnd.randint(-10, 10))
        q.append(left.get(x))
        q.append(right.get(x))
    while out and out[-1] is None:
        out.pop()
    return [out]
`;

  /* ================= Arrays & Hashing ================= */
  C({
    id: 'dsa-first-missing-positive', topic: 'arrays', diff: 'Hard', title: 'First Missing Positive', tags: ['LeetCode', 'Interview'], fn: 'firstMissingPositive',
    prompt: `<p>Return the smallest positive integer that is <b>not</b> in the unsorted array <code>nums</code>. Aim for O(n) time and O(1) extra space.</p>
${ex('nums = [3,4,-1,1]', '2')}${ex('nums = [7,8,9,11,12]', '1')}`,
    hints: ['The answer is always in 1..n+1.', 'Cyclic placement: put value v at index v−1 by swapping, then scan for the first index i where nums[i] ≠ i+1.'],
    starter: `class Solution:
    def firstMissingPositive(self, nums: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def firstMissingPositive(self, nums):
        n = len(nums)
        for i in range(n):
            while 1 <= nums[i] <= n and nums[nums[i] - 1] != nums[i]:
                j = nums[i] - 1
                nums[i], nums[j] = nums[j], nums[i]
        for i in range(n):
            if nums[i] != i + 1:
                return i + 1
        return n + 1
`,
    gen: `def gen(n, rnd):
    if n <= 20:
        return [[rnd.randint(-3, n + 2) for _ in range(n)]]
    nums = list(range(1, n + 1))
    nums[rnd.randrange(n)] = -rnd.randint(1, 9)
    rnd.shuffle(nums)
    return [nums]
`,
    examples: [[[1, 2, 0]], [[3, 4, -1, 1]], [[7, 8, 9, 11, 12]]],
    complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 256, max: 1 << 16, mutates: true },
  });

  /* ================= Strings ================= */
  C({
    id: 'dsa-longest-palindrome', topic: 'strings', diff: 'Medium', title: 'Longest Palindromic Substring', tags: ['LeetCode', 'Interview'], fn: 'longestPalindrome',
    prompt: `<p>Return the longest palindromic substring of <code>s</code>. If several have the same length, any of them is accepted.</p>
${ex('s = "babad"', '"bab"', '"aba" is also accepted.')}${ex('s = "cbbd"', '"bb"')}`,
    hints: ['Expand around each of the 2n−1 centres (single characters and gaps between characters).', 'Checking every substring is O(n³); expanding around centres is O(n²); Manacher is O(n).'],
    starter: `class Solution:
    def longestPalindrome(self, s: str) -> str:
        pass
`,
    solution: `class Solution:
    def longestPalindrome(self, s):
        best = ""
        for c in range(len(s)):
            for lo, hi in ((c, c), (c, c + 1)):
                while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
                    lo -= 1
                    hi += 1
                if hi - lo - 1 > len(best):
                    best = s[lo + 1:hi]
        return best
`,
    check: `def check(args, expected, got):
    s = args[0]
    return isinstance(got, str) and len(got) == len(expected) and got == got[::-1] and got in s
`,
    gen: `def gen(n, rnd):
    if n <= 30:
        return ["".join(rnd.choice("ab") for _ in range(max(n, 1)))]
    return ["a" * n]
`,
    examples: [['babad'], ['cbbd'], ['a']],
    complexity: { expected: 'O(n²)', space: 'O(1)', slope: 2, start: 64, max: 1 << 10 },
  });

  C({
    id: 'dsa-strstr-kmp', topic: 'strings', diff: 'Hard', title: 'Pattern Search (KMP)', tags: ['Interview', 'Coding Round'], fn: 'strStr',
    prompt: `<p>Return the index of the first occurrence of <code>needle</code> in <code>haystack</code>, or <code>-1</code>. The naive check is O(n·m). Implement a linear <b>O(n + m)</b> algorithm such as KMP. Hidden tests include inputs like <code>"aaaa…ab"</code> that are slow for the naive approach.</p>
${ex('haystack = "sadbutsad", needle = "sad"', '0')}${ex('haystack = "leetcode", needle = "leeto"', '-1')}`,
    hints: ['Build the LPS (longest proper prefix that is also a suffix) table for the needle.', 'On a mismatch, fall back to lps[k−1] instead of restarting, so the haystack pointer never moves backwards.'],
    starter: `class Solution:
    def strStr(self, haystack: str, needle: str) -> int:
        pass
`,
    solution: `class Solution:
    def strStr(self, haystack, needle):
        if not needle:
            return 0
        lps = [0] * len(needle)
        k = 0
        for i in range(1, len(needle)):
            while k and needle[i] != needle[k]:
                k = lps[k - 1]
            if needle[i] == needle[k]:
                k += 1
            lps[i] = k
        k = 0
        for i, ch in enumerate(haystack):
            while k and ch != needle[k]:
                k = lps[k - 1]
            if ch == needle[k]:
                k += 1
            if k == len(needle):
                return i - k + 1
        return -1
`,
    gen: `def gen(n, rnd):
    if n <= 30:
        hay = "".join(rnd.choice("ab") for _ in range(n))
        m = rnd.randint(1, 3)
        if hay and rnd.random() < 0.5:
            i = rnd.randrange(len(hay))
            return [hay, hay[i:i + m]]
        return [hay, "".join(rnd.choice("ab") for _ in range(m))]
    return ["a" * n + "b", "a" * (n // 4) + "b"]
`,
    examples: [['sadbutsad', 'sad'], ['leetcode', 'leeto'], ['aabaaabaaac', 'aabaaac']],
    complexity: { expected: 'O(n + m)', space: 'O(m)', slope: 1, start: 256, max: 1 << 16 },
  });

  /* ================= Stack & Queue ================= */
  C({
    id: 'dsa-daily-temps', topic: 'stack', diff: 'Medium', title: 'Daily Temperatures', tags: ['LeetCode', 'Interview'], fn: 'dailyTemperatures',
    prompt: `<p>For each day, return how many days you must wait for a <b>warmer</b> temperature, or <code>0</code> if none comes.</p>
${ex('temperatures = [73,74,75,71,69,72,76,73]', '[1, 1, 4, 2, 1, 1, 0, 0]')}`,
    hints: ['Use a monotonic stack of indices whose answer is still unknown. Each index is pushed and popped at most once.'],
    starter: `class Solution:
    def dailyTemperatures(self, temperatures: List[int]) -> List[int]:
        pass
`,
    solution: `class Solution:
    def dailyTemperatures(self, temperatures):
        ans = [0] * len(temperatures)
        st = []
        for i, t in enumerate(temperatures):
            while st and temperatures[st[-1]] < t:
                j = st.pop()
                ans[j] = i - j
            st.append(i)
        return ans
`,
    gen: `def gen(n, rnd):
    if n <= 40:
        return [[rnd.randint(30, 100) for _ in range(n)]]
    return [[100 - (i * 70) // n for i in range(n)]]
`,
    examples: [[[73, 74, 75, 71, 69, 72, 76, 73]], [[30, 40, 50, 60]], [[30, 60, 90]]],
    complexity: { expected: 'O(n)', space: 'O(n)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-largest-rectangle', topic: 'stack', diff: 'Hard', title: 'Largest Rectangle in Histogram', tags: ['LeetCode', 'Interview'], fn: 'largestRectangleArea',
    prompt: `<p>Given bar heights of a histogram (each bar is 1 wide), return the area of the largest rectangle that fits inside it.</p>
${ex('heights = [2,1,5,6,2,3]', '10', 'Bars 5 and 6 → height 5 × width 2.')}`,
    hints: ['Keep a stack of (start index, height) with increasing heights.', 'When a shorter bar arrives, pop taller bars and compute their areas. The popped bar\'s start becomes the new bar\'s start.'],
    starter: `class Solution:
    def largestRectangleArea(self, heights: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def largestRectangleArea(self, heights):
        st = []
        best = 0
        for i, h in enumerate(heights + [0]):
            start = i
            while st and st[-1][1] >= h:
                j, hh = st.pop()
                best = max(best, hh * (i - j))
                start = j
            st.append((start, h))
        return best
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(0, 10 ** 4) for _ in range(max(n, 1))]]
`,
    examples: [[[2, 1, 5, 6, 2, 3]], [[2, 4]], [[0]]],
    complexity: { expected: 'O(n)', space: 'O(n)', slope: 1, start: 256, max: 1 << 16 },
  });

  /* ================= Binary Search ================= */
  C({
    id: 'dsa-rotated-search', topic: 'bsearch', diff: 'Medium', title: 'Search in Rotated Sorted Array', tags: ['LeetCode', 'Interview'], fn: 'search',
    prompt: `<p>A sorted array of distinct integers was rotated at an unknown pivot, e.g. <code>[0,1,2,4,5,6,7]</code> → <code>[4,5,6,7,0,1,2]</code>. Return the index of <code>target</code> or <code>-1</code>, in <b>O(log n)</b>.</p>
${ex('nums = [4,5,6,7,0,1,2], target = 0', '4')}${ex('nums = [4,5,6,7,0,1,2], target = 3', '-1')}`,
    hints: ['At every mid, at least one half ([lo..mid] or [mid..hi]) is sorted. Check whether target lies inside that half.'],
    starter: `class Solution:
    def search(self, nums: List[int], target: int) -> int:
        pass
`,
    solution: `class Solution:
    def search(self, nums, target):
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[lo] <= nums[mid]:
                if nums[lo] <= target < nums[mid]:
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:
                if nums[mid] < target <= nums[hi]:
                    lo = mid + 1
                else:
                    hi = mid - 1
        return -1
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    if n <= 64:
        base = sorted(rnd.sample(range(-100, 100), n))
    else:
        base = list(range(0, 3 * n, 3))
    k = rnd.randrange(n)
    nums = base[k:] + base[:k]
    target = rnd.choice(nums) if rnd.random() < 0.6 else rnd.randrange(-110, 3 * n + 10)
    return [nums, target]
`,
    examples: [[[4, 5, 6, 7, 0, 1, 2], 0], [[4, 5, 6, 7, 0, 1, 2], 3], [[1], 0]],
    complexity: { expected: 'O(log n)', space: 'O(1)', slope: 0, start: 1024, max: 1 << 20 },
  });

  /* ================= Linked List ================= */
  C({
    id: 'dsa-reverse-list', topic: 'linked', diff: 'Easy', title: 'Reverse Linked List', tags: ['LeetCode', 'Interview'], fn: 'reverseList',
    argtypes: ['list'], rettype: 'list',
    prompt: `<p>Reverse a singly linked list and return the new head.</p>
${ex('head = [1,2,3,4,5]', '[5,4,3,2,1]')}${LL_NOTE}`,
    hints: ['Walk the list keeping prev, cur and next; point cur.next at prev.', 'The iterative version uses O(1) space. Recursion uses O(n) stack and fails on very long lists in Python.'],
    starter: `${LL_STARTER}class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        pass
`,
    solution: `class Solution:
    def reverseList(self, head):
        prev = None
        while head:
            head.next, prev, head = prev, head, head.next
        return prev
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(-100, 100) for _ in range(n)]]
`,
    examples: [[[1, 2, 3, 4, 5]], [[1, 2]], [[]]],
    complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 256, max: 1 << 15, mutates: true },
  });

  C({
    id: 'dsa-remove-nth', topic: 'linked', diff: 'Medium', title: 'Remove Nth Node From End', tags: ['LeetCode', 'Interview'], fn: 'removeNthFromEnd',
    argtypes: ['list', null], rettype: 'list',
    prompt: `<p>Remove the <code>n</code>-th node from the <b>end</b> of the list and return its head. Can you do it in one pass?</p>
${ex('head = [1,2,3,4,5], n = 2', '[1,2,3,5]')}${ex('head = [1], n = 1', '[]')}${LL_NOTE}`,
    hints: ['Start a dummy node before head. Move fast n+1 steps ahead, then move fast and slow together until fast is None.'],
    starter: `${LL_STARTER}class Solution:
    def removeNthFromEnd(self, head: Optional[ListNode], n: int) -> Optional[ListNode]:
        pass
`,
    solution: `class Solution:
    def removeNthFromEnd(self, head, n):
        dummy = ListNode(0, head)
        fast = slow = dummy
        for _ in range(n + 1):
            fast = fast.next
        while fast:
            fast = fast.next
            slow = slow.next
        slow.next = slow.next.next
        return dummy.next
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    vals = [rnd.randint(-100, 100) for _ in range(n)]
    return [vals, rnd.randint(1, n)]
`,
    examples: [[[1, 2, 3, 4, 5], 2], [[1], 1], [[1, 2], 1]],
    complexity: { expected: 'O(L)', space: 'O(1)', slope: 1, start: 256, max: 1 << 15, mutates: true },
  });

  C({
    id: 'dsa-merge-k-lists', topic: 'linked', diff: 'Hard', title: 'Merge k Sorted Lists', tags: ['LeetCode', 'Interview'], fn: 'mergeKLists',
    argtypes: ['lists'], rettype: 'list',
    prompt: `<p>Merge <code>k</code> sorted linked lists into one sorted list. With <code>N</code> total nodes, aim for <b>O(N log k)</b>. Merging the lists one at a time is O(N·k).</p>
${ex('lists = [[1,4,5],[1,3,4],[2,6]]', '[1,1,2,3,4,4,5,6]')}${LL_NOTE}`,
    hints: ['Keep a min-heap of (value, list index, node) holding the current head of each list.', 'Or merge the lists in pairs, divide-and-conquer style.'],
    starter: `${LL_STARTER}class Solution:
    def mergeKLists(self, lists: List[Optional[ListNode]]) -> Optional[ListNode]:
        pass
`,
    solution: `class Solution:
    def mergeKLists(self, lists):
        import heapq
        h = [(node.val, i, node) for i, node in enumerate(lists) if node]
        heapq.heapify(h)
        dummy = tail = ListNode()
        while h:
            v, i, node = heapq.heappop(h)
            tail.next = node
            tail = node
            if node.next:
                heapq.heappush(h, (node.next.val, i, node.next))
        return dummy.next
`,
    gen: `def gen(n, rnd):
    if n <= 20:
        k = rnd.randint(0, 4)
        return [[sorted(rnd.randint(-9, 9) for _ in range(rnd.randint(0, 4))) for _ in range(k)]]
    k = max(1, n // 8)
    return [[sorted(rnd.randint(-10 ** 6, 10 ** 6) for _ in range(8)) for _ in range(k)]]
`,
    examples: [[[[1, 4, 5], [1, 3, 4], [2, 6]]], [[]], [[[]]]],
    complexity: { expected: 'O(N log k)', space: 'O(k)', slope: 1, start: 256, max: 1 << 15, mutates: true },
  });

  /* ================= Trees ================= */
  C({
    id: 'dsa-max-depth', topic: 'trees', diff: 'Easy', title: 'Maximum Depth of Binary Tree', tags: ['LeetCode', 'Interview'], fn: 'maxDepth',
    argtypes: ['tree'],
    prompt: `<p>Return the number of nodes on the longest path from the root down to a leaf.</p>
${ex('root = [3,9,20,None,None,15,7]', '3')}${TREE_NOTE}`,
    hints: ['Recursive: 1 + max(depth(left), depth(right)). Iterative: BFS, counting levels.'],
    starter: `${TREE_STARTER}class Solution:
    def maxDepth(self, root: Optional[TreeNode]) -> int:
        pass
`,
    solution: `class Solution:
    def maxDepth(self, root):
        depth = 0
        level = [root] if root else []
        while level:
            depth += 1
            level = [c for node in level for c in (node.left, node.right) if c]
        return depth
`,
    gen: treeGen(0),
    examples: [[[3, 9, 20, null, null, 15, 7]], [[1, null, 2]], [[]]],
    complexity: { expected: 'O(n)', space: 'O(h)', slope: 1, start: 256, max: 1 << 15 },
  });

  C({
    id: 'dsa-level-order', topic: 'trees', diff: 'Medium', title: 'Binary Tree Level Order Traversal', tags: ['LeetCode', 'Interview'], fn: 'levelOrder',
    argtypes: ['tree'],
    prompt: `<p>Return the values level by level, left to right, as a list of lists.</p>
${ex('root = [3,9,20,None,None,15,7]', '[[3],[9,20],[15,7]]')}${TREE_NOTE}`,
    hints: ['BFS with a deque. Process exactly len(queue) nodes per level.'],
    starter: `${TREE_STARTER}class Solution:
    def levelOrder(self, root: Optional[TreeNode]) -> List[List[int]]:
        pass
`,
    solution: `class Solution:
    def levelOrder(self, root):
        out = []
        level = [root] if root else []
        while level:
            out.append([n.val for n in level])
            level = [c for n in level for c in (n.left, n.right) if c]
        return out
`,
    gen: treeGen(0),
    examples: [[[3, 9, 20, null, null, 15, 7]], [[1]], [[]]],
    complexity: { expected: 'O(n)', space: 'O(w) — widest level', slope: 1, start: 256, max: 1 << 15 },
  });

  C({
    id: 'dsa-max-path-sum', topic: 'trees', diff: 'Hard', title: 'Binary Tree Maximum Path Sum', tags: ['LeetCode', 'Interview'], fn: 'maxPathSum',
    argtypes: ['tree'],
    prompt: `<p>A path is any sequence of connected nodes, each used at most once. It doesn't have to pass through the root. Return the maximum sum over all non-empty paths.</p>
${ex('root = [-10,9,20,None,None,15,7]', '42', '15 → 20 → 7')}${TREE_NOTE}`,
    hints: ['Post-order: gain(node) = node.val + max(0, gain(left), gain(right)) is the best downward path.', 'At each node, update the answer with node.val + max(0, gain(left)) + max(0, gain(right)).'],
    starter: `${TREE_STARTER}class Solution:
    def maxPathSum(self, root: Optional[TreeNode]) -> int:
        pass
`,
    solution: `class Solution:
    def maxPathSum(self, root):
        best = [root.val]
        def gain(node):
            if not node:
                return 0
            l = max(gain(node.left), 0)
            r = max(gain(node.right), 0)
            best[0] = max(best[0], node.val + l + r)
            return node.val + max(l, r)
        gain(root)
        return best[0]
`,
    gen: treeGen(1),
    small: [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20],
    examples: [[[1, 2, 3]], [[-10, 9, 20, null, null, 15, 7]], [[-3]]],
    complexity: { expected: 'O(n)', space: 'O(h)', slope: 1, start: 256, max: 1 << 15 },
  });

  /* ================= Heaps ================= */
  C({
    id: 'dsa-last-stone', topic: 'heaps', diff: 'Easy', title: 'Last Stone Weight', tags: ['LeetCode', 'Coding Round'], fn: 'lastStoneWeight',
    prompt: `<p>Each turn, smash the two heaviest stones <code>x ≤ y</code> together. If <code>x == y</code> both are destroyed; otherwise one stone of weight <code>y − x</code> is left. Return the weight of the last stone, or <code>0</code> if none remain.</p>
${ex('stones = [2,7,4,1,8,1]', '1')}`,
    hints: ['A max-heap (push negated weights into heapq) gives each round in O(log n). Re-sorting every round is O(n² log n).'],
    starter: `class Solution:
    def lastStoneWeight(self, stones: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def lastStoneWeight(self, stones):
        import heapq
        h = [-s for s in stones]
        heapq.heapify(h)
        while len(h) > 1:
            a = -heapq.heappop(h)
            b = -heapq.heappop(h)
            if a != b:
                heapq.heappush(h, -(a - b))
        return -h[0] if h else 0
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(1, 1000) for _ in range(max(n, 1))]]
`,
    examples: [[[2, 7, 4, 1, 8, 1]], [[1]], [[3, 3]]],
    complexity: { expected: 'O(n log n)', space: 'O(n)', slope: 1, start: 256, max: 1 << 15, mutates: true },
  });

  C({
    id: 'dsa-median-stream', topic: 'heaps', diff: 'Hard', title: 'Median of a Data Stream', tags: ['LeetCode', 'Interview'], fn: 'running_median',
    prompt: `<p>Numbers arrive one at a time. After each arrival, record the median of everything seen so far. Return the list of medians as floats.</p>
${ex('nums = [5,15,1,3]', '[5.0, 10.0, 5.0, 4.0]')}`,
    hints: ['Use two heaps: a max-heap for the lower half and a min-heap for the upper half, kept balanced so their sizes differ by at most 1.', 'Each insert costs O(log n), and the median is read from the heap tops in O(1).'],
    starter: `def running_median(nums: list[int]) -> list[float]:
    pass
`,
    solution: `def running_median(nums):
    import heapq
    lo, hi, out = [], [], []
    for x in nums:
        heapq.heappush(lo, -x)
        heapq.heappush(hi, -heapq.heappop(lo))
        if len(hi) > len(lo):
            heapq.heappush(lo, -heapq.heappop(hi))
        out.append(float(-lo[0]) if len(lo) > len(hi) else (-lo[0] + hi[0]) / 2)
    return out
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(-10 ** 5, 10 ** 5) for _ in range(n)]]
`,
    compare: 'float',
    examples: [[[5, 15, 1, 3]], [[2]], [[1, 2, 3, 4]]],
    complexity: { expected: 'O(n log n)', space: 'O(n)', slope: 1, start: 256, max: 1 << 15 },
  });

  /* ================= Graphs ================= */
  C({
    id: 'dsa-path-exists', topic: 'graphs', diff: 'Easy', title: 'Find if Path Exists in Graph', tags: ['LeetCode', 'Graphs'], fn: 'validPath',
    prompt: `<p>An <b>undirected</b> graph has nodes <code>0..n-1</code> and the given edges. Return <code>True</code> if there is a path from <code>source</code> to <code>destination</code>.</p>
${ex('n = 3, edges = [[0,1],[1,2],[2,0]], source = 0, destination = 2', 'True')}${ex('n = 6, edges = [[0,1],[0,2],[3,5],[5,4],[4,3]], source = 0, destination = 5', 'False')}`,
    hints: ['BFS/DFS from source over an adjacency list, or union-find on the edges.', 'Use an explicit stack or queue: recursive DFS can hit Python\'s recursion limit.'],
    starter: `class Solution:
    def validPath(self, n: int, edges: List[List[int]], source: int, destination: int) -> bool:
        pass
`,
    solution: `class Solution:
    def validPath(self, n, edges, source, destination):
        parent = list(range(n))
        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x
        for a, b in edges:
            parent[find(a)] = find(b)
        return find(source) == find(destination)
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    m = (n * 3) // 5
    edges = [[rnd.randrange(n), rnd.randrange(n)] for _ in range(m)]
    return [n, edges, rnd.randrange(n), rnd.randrange(n)]
`,
    examples: [[3, [[0, 1], [1, 2], [2, 0]], 0, 2], [6, [[0, 1], [0, 2], [3, 5], [5, 4], [4, 3]], 0, 5]],
    complexity: { expected: 'O(V + E)', space: 'O(V + E)', slope: 1, start: 256, max: 1 << 14 },
  });

  /* ================= Greedy ================= */
  C({
    id: 'dsa-candy', topic: 'greedy', diff: 'Hard', title: 'Candy', tags: ['LeetCode', 'Interview'], fn: 'candy',
    prompt: `<p>Children stand in a line with <code>ratings</code>. Every child gets at least one candy, and a child with a higher rating than a neighbour gets more candies than that neighbour. Return the minimum total number of candies.</p>
${ex('ratings = [1,0,2]', '5', '2, 1, 2')}${ex('ratings = [1,2,2]', '4', '1, 2, 1')}`,
    hints: ['Two passes: left→right fixes the "higher than left neighbour" rule, right→left fixes the right-neighbour rule (take the max).'],
    starter: `class Solution:
    def candy(self, ratings: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def candy(self, ratings):
        n = len(ratings)
        c = [1] * n
        for i in range(1, n):
            if ratings[i] > ratings[i - 1]:
                c[i] = c[i - 1] + 1
        for i in range(n - 2, -1, -1):
            if ratings[i] > ratings[i + 1]:
                c[i] = max(c[i], c[i + 1] + 1)
        return sum(c)
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    if n <= 30:
        return [[rnd.randint(0, 5) for _ in range(n)]]
    return [[n - i + rnd.randint(0, 2) for i in range(n)]]
`,
    examples: [[[1, 0, 2]], [[1, 2, 2]], [[5]]],
    complexity: { expected: 'O(n)', space: 'O(n)', slope: 1, start: 256, max: 1 << 16 },
  });

  /* ================= Recursion & Backtracking ================= */
  C({
    id: 'dsa-binary-strings', topic: 'backtrack', diff: 'Easy', title: 'Generate Binary Strings', tags: ['Basics', 'Coding Round'], fn: 'binary_strings',
    prompt: `<p>Return every binary string of length <code>n</code>, in lexicographic order. This is the "choose 0, then choose 1" pattern at the heart of backtracking.</p>
${ex('n = 2', '["00", "01", "10", "11"]')}${ex('n = 0', '[""]')}`,
    hints: ['Recurse with the prefix built so far. When its length reaches n, record it.'],
    starter: `def binary_strings(n: int) -> list[str]:
    pass
`,
    solution: `def binary_strings(n):
    out = []
    def go(prefix):
        if len(prefix) == n:
            out.append(prefix)
            return
        go(prefix + "0")
        go(prefix + "1")
    go("")
    return out
`,
    gen: `def gen(n, rnd):
    return [min(n, 10)]
`,
    small: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    hidden: 11,
    examples: [[2], [0], [3]],
    complexity: { expected: 'O(n · 2ⁿ)', space: 'O(n) recursion + output', timed: false },
  });

  C({
    id: 'dsa-subsets', topic: 'backtrack', diff: 'Medium', title: 'Subsets', tags: ['LeetCode', 'Interview'], fn: 'subsets',
    prompt: `<p>Given distinct integers, return all possible subsets (the power set), in any order.</p>
${ex('nums = [1,2,3]', '[[],[1],[2],[1,2],[3],[1,3],[2,3],[1,2,3]]')}`,
    hints: ['For each element, branch on "take it" or "skip it". Or iterate: for every existing subset, add a copy that includes x.'],
    starter: `class Solution:
    def subsets(self, nums: List[int]) -> List[List[int]]:
        pass
`,
    solution: `class Solution:
    def subsets(self, nums):
        out = [[]]
        for x in nums:
            out += [s + [x] for s in out]
        return out
`,
    gen: `def gen(n, rnd):
    return [rnd.sample(range(-10, 10), min(n, 9))]
`,
    small: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    compare: 'nested_unordered',
    examples: [[[1, 2, 3]], [[0]], [[]]],
    complexity: { expected: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ) output', timed: false },
  });

  C({
    id: 'dsa-permutations', topic: 'backtrack', diff: 'Medium', title: 'Permutations', tags: ['LeetCode', 'Interview'], fn: 'permute',
    prompt: `<p>Given distinct integers, return all possible permutations, in any order.</p>
${ex('nums = [1,2,3]', '[[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]')}`,
    hints: ['Backtrack: choose an unused number, recurse, then un-choose it. A used[] array or in-place swapping both work.'],
    starter: `class Solution:
    def permute(self, nums: List[int]) -> List[List[int]]:
        pass
`,
    solution: `class Solution:
    def permute(self, nums):
        out = []
        def go(path, rest):
            if not rest:
                out.append(path)
                return
            for i in range(len(rest)):
                go(path + [rest[i]], rest[:i] + rest[i + 1:])
        go([], list(nums))
        return out
`,
    gen: `def gen(n, rnd):
    return [rnd.sample(range(-10, 10), min(n, 6))]
`,
    small: [0, 1, 2, 3, 4, 5, 6],
    compare: 'unordered',
    examples: [[[1, 2, 3]], [[0, 1]], [[1]]],
    complexity: { expected: 'O(n · n!)', space: 'O(n · n!) output', timed: false },
  });

  C({
    id: 'dsa-n-queens', topic: 'backtrack', diff: 'Hard', title: 'N-Queens II', tags: ['LeetCode', 'Interview'], fn: 'totalNQueens',
    prompt: `<p>Return the number of ways to place <code>n</code> queens on an <code>n × n</code> chessboard so that no two queens attack each other.</p>
${ex('n = 4', '2')}${ex('n = 1', '1')}`,
    hints: ['Place one queen per row. Track used columns and both diagonals (r−c and r+c) in sets for O(1) conflict checks.', 'Bitmasks make it even faster.'],
    starter: `class Solution:
    def totalNQueens(self, n: int) -> int:
        pass
`,
    solution: `class Solution:
    def totalNQueens(self, n):
        cols, d1, d2 = set(), set(), set()
        def go(r):
            if r == n:
                return 1
            total = 0
            for c in range(n):
                if c in cols or r - c in d1 or r + c in d2:
                    continue
                cols.add(c)
                d1.add(r - c)
                d2.add(r + c)
                total += go(r + 1)
                cols.discard(c)
                d1.discard(r - c)
                d2.discard(r + c)
            return total
        return go(0)
`,
    gen: `def gen(n, rnd):
    return [max(1, min(n, 9))]
`,
    small: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    hidden: 9,
    examples: [[4], [1], [6]],
    complexity: { expected: 'O(n!)', space: 'O(n)', timed: false },
  });

  /* ================= Sorting ================= */
  C({
    id: 'dsa-merge-sorted', topic: 'sorting', diff: 'Easy', title: 'Merge Two Sorted Arrays', tags: ['Basics', 'Coding Round'], fn: 'merge_sorted',
    prompt: `<p>Given two sorted lists, return one sorted list containing all elements. This is the merge step of merge sort. Aim for O(n + m).</p>
${ex('a = [1,3,5], b = [2,3,6]', '[1, 2, 3, 3, 5, 6]')}`,
    hints: ['Two pointers: repeatedly take the smaller head, then append whatever is left.'],
    starter: `def merge_sorted(a: list[int], b: list[int]) -> list[int]:
    pass
`,
    solution: `def merge_sorted(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    return out + a[i:] + b[j:]
`,
    gen: `def gen(n, rnd):
    a = sorted(rnd.randint(-1000, 1000) for _ in range(n))
    b = sorted(rnd.randint(-1000, 1000) for _ in range(rnd.randint(0, max(n, 1))))
    return [a, b]
`,
    examples: [[[1, 3, 5], [2, 3, 6]], [[], [1]], [[4], []]],
    complexity: { expected: 'O(n + m)', space: 'O(n + m)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-sort-colors', topic: 'sorting', diff: 'Medium', title: 'Sort Colors (Dutch Flag)', tags: ['LeetCode', 'Interview'], fn: 'sortColors',
    inplace: 0,
    prompt: `<p><code>nums</code> holds only 0s, 1s and 2s. Sort it <b>in place</b> (return nothing) in one pass with O(1) extra space, without using <code>sort()</code>.</p>
${ex('nums = [2,0,2,1,1,0]', 'nums becomes [0,0,1,1,2,2]')}`,
    hints: ["Dijkstra's Dutch national flag: pointers lo, mid, hi. 0 → swap with lo, 2 → swap with hi, 1 → move on."],
    starter: `class Solution:
    def sortColors(self, nums: List[int]) -> None:
        """Do not return anything, modify nums in-place instead."""
        pass
`,
    solution: `class Solution:
    def sortColors(self, nums):
        lo, mid, hi = 0, 0, len(nums) - 1
        while mid <= hi:
            if nums[mid] == 0:
                nums[lo], nums[mid] = nums[mid], nums[lo]
                lo += 1
                mid += 1
            elif nums[mid] == 2:
                nums[mid], nums[hi] = nums[hi], nums[mid]
                hi -= 1
            else:
                mid += 1
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(0, 2) for _ in range(max(n, 1))]]
`,
    examples: [[[2, 0, 2, 1, 1, 0]], [[2, 0, 1]], [[0]]],
    complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 256, max: 1 << 16, mutates: true },
  });

  C({
    id: 'dsa-count-inversions', topic: 'sorting', diff: 'Hard', title: 'Count Inversions', tags: ['Interview', 'Coding Round'], fn: 'count_inversions',
    prompt: `<p>An inversion is a pair <code>i &lt; j</code> with <code>nums[i] &gt; nums[j]</code>. Count them in <b>O(n log n)</b>. Checking every pair is O(n²).</p>
${ex('nums = [2,4,1,3,5]', '3', '(2,1), (4,1), (4,3)')}`,
    hints: ['Modify merge sort: when taking from the right half, every element still left in the left half forms an inversion with it.'],
    starter: `def count_inversions(nums: list[int]) -> int:
    pass
`,
    solution: `def count_inversions(nums):
    def sort(a):
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, x = sort(a[:mid])
        right, y = sort(a[mid:])
        merged, i, j, inv = [], 0, 0, x + y
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                merged.append(left[i])
                i += 1
            else:
                merged.append(right[j])
                j += 1
                inv += len(left) - i
        merged += left[i:] + right[j:]
        return merged, inv
    return sort(list(nums))[1]
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(-10 ** 4, 10 ** 4) for _ in range(n)]]
`,
    examples: [[[2, 4, 1, 3, 5]], [[5, 4, 3, 2, 1]], [[1, 2, 3]]],
    complexity: { expected: 'O(n log n)', space: 'O(n)', slope: 1, start: 256, max: 1 << 15 },
  });

  /* ================= Math & Bits ================= */
  C({
    id: 'dsa-single-number', topic: 'bits', diff: 'Easy', title: 'Single Number', tags: ['LeetCode', 'Interview'], fn: 'singleNumber',
    prompt: `<p>Every element appears twice except one. Find it in O(n) time and <b>O(1)</b> extra space.</p>
${ex('nums = [4,1,2,1,2]', '4')}`,
    hints: ['x ^ x = 0 and x ^ 0 = x, so XOR-ing everything cancels the pairs.'],
    starter: `class Solution:
    def singleNumber(self, nums: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def singleNumber(self, nums):
        r = 0
        for x in nums:
            r ^= x
        return r
`,
    gen: `def gen(n, rnd):
    k = max(0, n // 2)
    vals = rnd.sample(range(-10 ** 6, 10 ** 6), k + 1)
    nums = vals[:-1] * 2 + [vals[-1]]
    rnd.shuffle(nums)
    return [nums]
`,
    examples: [[[2, 2, 1]], [[4, 1, 2, 1, 2]], [[1]]],
    complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 256, max: 1 << 17 },
  });

  C({
    id: 'dsa-count-bits', topic: 'bits', diff: 'Medium', title: 'Counting Bits', tags: ['LeetCode', 'DP'], fn: 'countBits',
    prompt: `<p>Return a list <code>ans</code> of length <code>n + 1</code> where <code>ans[i]</code> is the number of 1-bits in <code>i</code>.</p>
${ex('n = 5', '[0, 1, 1, 2, 1, 2]')}`,
    hints: ['ans[i] = ans[i >> 1] + (i & 1), or ans[i] = ans[i & (i − 1)] + 1.'],
    starter: `class Solution:
    def countBits(self, n: int) -> List[int]:
        pass
`,
    solution: `class Solution:
    def countBits(self, n):
        ans = [0] * (n + 1)
        for i in range(1, n + 1):
            ans[i] = ans[i >> 1] + (i & 1)
        return ans
`,
    gen: `def gen(n, rnd):
    return [n]
`,
    examples: [[2], [5], [0]],
    complexity: { expected: 'O(n)', space: 'O(1) extra', slope: 1, start: 1024, max: 1 << 17 },
  });

  C({
    id: 'dsa-max-xor', topic: 'bits', diff: 'Hard', title: 'Maximum XOR of Two Numbers', tags: ['LeetCode', 'Interview'], fn: 'findMaximumXOR',
    prompt: `<p>Return the maximum of <code>nums[i] XOR nums[j]</code> over all pairs (<code>0 ≤ nums[i] &lt; 2³¹</code>). Checking every pair is O(n²). Aim for O(n · 31).</p>
${ex('nums = [3,10,5,25,2,8]', '28', '5 XOR 25 = 28')}`,
    hints: ['Build the answer greedily bit by bit, from bit 30 down. Ask whether two prefixes can make that bit 1 (a set of prefixes, or a binary trie).', 'a ^ b = c  ⇔  a ^ c = b'],
    starter: `class Solution:
    def findMaximumXOR(self, nums: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def findMaximumXOR(self, nums):
        best = 0
        mask = 0
        for b in range(30, -1, -1):
            mask |= 1 << b
            prefixes = {x & mask for x in nums}
            cand = best | (1 << b)
            if any(cand ^ p in prefixes for p in prefixes):
                best = cand
        return best
`,
    gen: `def gen(n, rnd):
    return [[rnd.randrange(2 ** 31) for _ in range(max(n, 1))]]
`,
    examples: [[[3, 10, 5, 25, 2, 8]], [[0]], [[14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70]]],
    complexity: { expected: 'O(n · 31)', space: 'O(n)', slope: 1, start: 256, max: 1 << 15 },
  });

  /* ================= Complexity MCQs ================= */
  M('twoptr', 'Medium', 'Why sliding window is O(n)',
    'A sliding-window loop has a <code>while</code> inside a <code>for</code>. Why is it still O(n) overall?',
    ['Python optimises nested loops', 'Each pointer only moves forward, so the left pointer advances at most n times in total (amortised)', 'The inner loop always runs once', 'It is actually O(n²)'], 1,
    'Count total pointer moves, not loop nesting: right moves n times and left moves at most n times, so the total is 2n steps, which is O(n).');
  M('strings', 'Medium', 'String building', 'Building a string with <code>s += ch</code> inside a loop of n iterations is, in the worst case…',
    ['O(n)', 'O(n²) — strings are immutable, so each += may copy the whole string', 'O(log n)', 'O(1)'], 1,
    'CPython sometimes optimises in-place appends, but you can\'t rely on it. Collect pieces in a list and call `"".join(parts)` once for a guaranteed O(n).');
  M('bsearch', 'Medium', 'bisect.insort cost', 'What is the time complexity of <code>bisect.insort(a, x)</code> on a Python list of length n?',
    ['O(log n)', 'O(n) — finding the slot is O(log n), but inserting shifts later elements', 'O(1)', 'O(n log n)'], 1,
    'Binary search finds the position quickly, but list.insert moves every later element (a fast memmove, still linear).');
  M('linked', 'Easy', 'Linked list access', 'How long does it take to reach the k-th node of a singly linked list from its head?',
    ['O(1)', 'O(k)', 'O(log k)', 'O(k²)'], 1,
    'There is no random access: you follow k next pointers. That\'s why "remove n-th from end" uses two pointers in one pass.');
  M('trees', 'Medium', 'Unbalanced BST', 'Inserting 1, 2, 3, …, n into a plain (non-self-balancing) BST, what does a search cost in the worst case?',
    ['O(log n)', 'O(n) — sorted inserts make the tree a linked-list-shaped chain', 'O(1)', 'O(n log n)'], 1,
    'BST operations are O(h). Self-balancing trees (AVL, red-black) keep h = O(log n).');
  M('trees', 'Medium', 'Recursion space', 'What extra space does a recursive DFS use on a tree of height h?',
    ['O(1)', 'O(h) for the call stack — O(n) for a skewed tree', 'O(n²)', 'O(log n) always'], 1,
    'Each pending call keeps a stack frame. Python\'s default recursion limit (~1000) is why deep trees need iterative DFS.');
  M('heaps', 'Hard', 'heapify cost', 'What is the time complexity of <code>heapq.heapify(list_of_n)</code>?',
    ['O(n log n)', 'O(n)', 'O(log n)', 'O(n²)'], 1,
    'Bottom-up heap construction sifts down from the middle. Most nodes are near the leaves and move only a little, so the total is O(n). Pushing n items one at a time is O(n log n).');
  M('graphs', 'Medium', 'Dijkstra cost', 'What is the time complexity of Dijkstra with a binary heap (like <code>heapq</code>)?',
    ['O(V²)', 'O((V + E) log V)', 'O(V · E)', 'O(E)'], 1,
    'Every edge relaxation may push onto the heap (log V each), and every node is popped once. Bellman–Ford is O(V·E).');
  M('graphs', 'Hard', 'Negative edges', 'Why can Dijkstra give wrong answers when some edge weights are negative?',
    ['Heaps cannot store negative numbers', 'Once a node is popped its distance is treated as final, but a later negative edge could still shorten it', 'Negative edges create cycles', 'It works fine'], 1,
    'Dijkstra\'s greedy choice assumes paths only get longer. Use Bellman–Ford (which also detects negative cycles) or SPFA instead.');
  M('dp', 'Hard', 'Optimising DP space', 'Edit distance fills an (m+1)×(n+1) table where each cell depends only on the previous row. What extra space is really needed?',
    ['O(m · n)', 'O(min(m, n)) — keep two rows over the shorter string', 'O(1)', 'O(m + n)²'], 1,
    'Rolling arrays are a standard trick when dp[i] depends only on dp[i−1]. The time is still O(m·n).');
  M('backtrack', 'Easy', 'How many subsets?', 'How many subsets (including the empty set) does a set of n distinct elements have?',
    ['n²', '2ⁿ', 'n!', 'n'], 1,
    'Each element is either in or out: 2 × 2 × … × 2 = 2ⁿ. That makes subset-generation inherently exponential.');
  M('bits', 'Easy', 'x & (x − 1)', 'What does <code>x &amp; (x - 1)</code> do for a positive integer <code>x</code>?',
    ['Doubles x', 'Clears the lowest set bit — and it equals 0 exactly when x is a power of two', 'Flips every bit', 'Returns the highest bit'], 1,
    'Subtracting 1 flips the lowest 1-bit and every bit below it, so the AND clears exactly that bit. Kernighan\'s popcount loops on this.');
  M('sorting', 'Easy', 'Stable sorting', 'What does it mean that a sort is <b>stable</b>?',
    ['It never crashes', 'Elements with equal keys keep their original relative order', 'It always runs in O(n log n)', 'It sorts in place'], 1,
    'Stability lets you sort by several keys in passes (secondary key first, then primary). Python\'s sort is stable.');
})();
