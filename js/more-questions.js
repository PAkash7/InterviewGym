/* InterviewGym — question pack 2: 10–20 extra questions for every category.
 * Loaded after questions.js and dsa-chapters.js.
 */
(function () {
  'use strict';
  const Q = window.PREP_QUESTIONS;

  const h = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const ex = (input, output, note) =>
    `<div class="ex"><div><span>Input</span><code>${h(input)}</code></div><div><span>Output</span><code>${h(output)}</code></div>${note ? `<div class="ex-note">${note}</div>` : ''}</div>`;

  const counters = {};
  for (const q of Q) if (q.type === 'mcq') counters[q.cat] = (counters[q.cat] || 0) + 1;
  // M(cat, level, title, questionHTML, options, answerIndex, explanation, code?, dsaChapter?)
  function M(cat, diff, title, q, options, answer, explain, code, topic) {
    counters[cat] = (counters[cat] || 0) + 1;
    const o = { id: `${cat}-mcq-${counters[cat]}`, type: 'mcq', cat, diff, title, q, options, answer, explain,
      code: code || null, tags: code ? ['Interview', 'Code Output'] : ['Interview'] };
    if (topic) o.topic = topic;
    Q.push(o);
  }
  const C = (o) => Q.push(Object.assign({ type: 'code', hidden: 25, compare: 'exact' }, o));
  const SQL = (o) => Q.push(Object.assign({ type: 'sql', cat: 'db', tags: ['Coding Round', 'Interview'] }, o));

  /* ======================================================================
   * DSA · Python (+11)
   * ==================================================================== */
  C({
    id: 'dsa-valid-anagram', cat: 'dsa', topic: 'strings', diff: 'Easy', title: 'Valid Anagram', tags: ['LeetCode', 'Interview'], fn: 'isAnagram',
    prompt: `<p>Return <code>True</code> if <code>t</code> is an anagram of <code>s</code>, meaning it uses exactly the same letters the same number of times.</p>
${ex('s = "anagram", t = "nagaram"', 'True')}${ex('s = "rat", t = "car"', 'False')}`,
    hints: ['Compare letter counts with collections.Counter, or a 26-slot array.'],
    starter: `class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        pass
`,
    solution: `class Solution:
    def isAnagram(self, s, t):
        from collections import Counter
        return Counter(s) == Counter(t)
`,
    gen: `def gen(n, rnd):
    s = [rnd.choice("abcde") for _ in range(n)]
    t = s[:]
    rnd.shuffle(t)
    if n < 40 and t and rnd.random() < 0.4:
        t[rnd.randrange(len(t))] = rnd.choice("abcdef")
    return ["".join(s), "".join(t)]
`,
    examples: [['anagram', 'nagaram'], ['rat', 'car'], ['', '']],
    complexity: { expected: 'O(n)', space: 'O(1) — fixed alphabet', slope: 1, start: 512, max: 1 << 17 },
  });

  C({
    id: 'dsa-container-water', cat: 'dsa', topic: 'twoptr', diff: 'Medium', title: 'Container With Most Water', tags: ['LeetCode', 'Interview'], fn: 'maxArea',
    prompt: `<p>Each <code>height[i]</code> is a vertical line at x = i. Pick two lines that, together with the x-axis, hold the most water. Return that amount: <code>min(h[i], h[j]) × (j − i)</code>.</p>
${ex('height = [1,8,6,2,5,4,8,3,7]', '49')}`,
    hints: ['Start with the widest pair. Always move the pointer at the shorter line: moving the taller one can never help.'],
    starter: `class Solution:
    def maxArea(self, height: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def maxArea(self, height):
        l, r = 0, len(height) - 1
        best = 0
        while l < r:
            best = max(best, min(height[l], height[r]) * (r - l))
            if height[l] < height[r]:
                l += 1
            else:
                r -= 1
        return best
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(0, 10 ** 4) for _ in range(max(n, 2))]]
`,
    examples: [[[1, 8, 6, 2, 5, 4, 8, 3, 7]], [[1, 1]]],
    complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-house-robber', cat: 'dsa', topic: 'dp', diff: 'Medium', title: 'House Robber', tags: ['LeetCode', 'DP'], fn: 'rob',
    prompt: `<p>Houses in a row hold <code>nums[i]</code> money. You can't rob two adjacent houses. Return the most money you can rob.</p>
${ex('nums = [2,7,9,3,1]', '12', '2 + 9 + 1')}`,
    hints: ['best(i) = max(best(i−1), best(i−2) + nums[i]). Keep only two running values.'],
    starter: `class Solution:
    def rob(self, nums: List[int]) -> int:
        pass
`,
    solution: `class Solution:
    def rob(self, nums):
        take, skip = 0, 0
        for x in nums:
            take, skip = skip + x, max(take, skip)
        return max(take, skip)
`,
    gen: `def gen(n, rnd):
    return [[rnd.randint(0, 400) for _ in range(max(n, 1))]]
`,
    small: [1, 2, 3, 4, 5, 6, 8, 10, 12, 14],
    examples: [[[1, 2, 3, 1]], [[2, 7, 9, 3, 1]], [[5]]],
    complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 256, max: 1 << 16 },
  });

  C({
    id: 'dsa-sliding-window-max', cat: 'dsa', topic: 'stack', diff: 'Hard', title: 'Sliding Window Maximum', tags: ['LeetCode', 'Interview'], fn: 'maxSlidingWindow',
    prompt: `<p>Slide a window of size <code>k</code> across <code>nums</code> and return the maximum of each window. <code>max(nums[i:i+k])</code> for every i is O(n·k). Aim for <b>O(n)</b>.</p>
${ex('nums = [1,3,-1,-3,5,3,6,7], k = 3', '[3, 3, 5, 5, 6, 7]')}`,
    hints: ['Keep a deque of indices whose values are decreasing. The front is the current max; drop it once it leaves the window.'],
    starter: `class Solution:
    def maxSlidingWindow(self, nums: List[int], k: int) -> List[int]:
        pass
`,
    solution: `class Solution:
    def maxSlidingWindow(self, nums, k):
        from collections import deque
        dq = deque()
        out = []
        for i, x in enumerate(nums):
            while dq and nums[dq[-1]] <= x:
                dq.pop()
            dq.append(i)
            if dq[0] <= i - k:
                dq.popleft()
            if i >= k - 1:
                out.append(nums[dq[0]])
        return out
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    nums = [rnd.randint(-10 ** 4, 10 ** 4) for _ in range(n)]
    k = rnd.randint(1, n) if n <= 40 else n // 2
    return [nums, k]
`,
    examples: [[[1, 3, -1, -3, 5, 3, 6, 7], 3], [[1], 1], [[9, 8, 7], 2]],
    complexity: { expected: 'O(n)', space: 'O(k)', slope: 1, start: 256, max: 1 << 16 },
  });

  M('dsa', 'Easy', 'Floating point', 'What does this print?', ['True', 'False', '0.3', 'TypeError'], 1,
    "Binary floating point can't represent 0.1 or 0.2 exactly, so the sum is 0.30000000000000004. Compare floats with `math.isclose`, and use `decimal.Decimal` for money.",
    `print(0.1 + 0.2 == 0.3)`, 'basics');
  M('dsa', 'Easy', 'Prefix sums', 'After O(n) preprocessing into a prefix-sum array, how fast can you answer "sum of nums[i..j]"?',
    ['O(1)', 'O(log n)', 'O(j − i)', 'O(n)'], 0,
    'With prefix[k] = nums[0] + … + nums[k−1], the range sum is prefix[j+1] − prefix[i]: one subtraction per query.', null, 'arrays');
  M('dsa', 'Easy', 'BST inorder', 'An inorder traversal (left, node, right) of a binary <b>search</b> tree visits values in…',
    ['Random order', 'Sorted ascending order', 'Level order', 'Reverse insertion order'], 1,
    'Everything in the left subtree is smaller and everything in the right is larger, so inorder gives sorted output. That is the standard way to validate a BST.', null, 'trees');
  M('dsa', 'Medium', 'Monotonic stack', 'Why is a monotonic-stack pass (e.g. "next greater element") O(n) even though it has a loop inside a loop?',
    ['Python optimises it', 'Each index is pushed once and popped at most once, so there are at most 2n stack operations in total', 'The inner loop runs at most twice', 'It is actually O(n log n)'], 1,
    'This is amortised analysis: count total pushes and pops over the whole run, not the cost of one iteration.', null, 'stack');
  M('dsa', 'Medium', 'Memoization vs tabulation', 'Which statement is correct?',
    ['Memoization is bottom-up; tabulation is top-down', 'Memoization caches a top-down recursion; tabulation fills a table bottom-up in dependency order', 'They have different time complexities', 'Tabulation always uses more memory'], 1,
    'Both solve each subproblem once. Memoization is easy to write and only computes states it reaches, but risks deep recursion. Tabulation avoids the call stack and makes space optimisation (rolling arrays) easy.', null, 'dp');
  M('dsa', 'Hard', 'When greedy fails', 'Coins are [1, 3, 4] and the amount is 6. What does "always take the largest coin that fits" return, and what is optimal?',
    ['Greedy 2, optimal 2', 'Greedy 3 (4+1+1), optimal 2 (3+3)', 'Greedy 2, optimal 3', 'Both 3'], 1,
    'Greedy coin change is only correct for "canonical" coin systems, such as most real currencies. In general you need DP, as in the Coin Change problem.', null, 'greedy');
  M('dsa', 'Hard', 'Union-Find speed', 'With path compression <b>and</b> union by rank, what is the amortised cost per Union-Find operation?',
    ['O(log n)', 'O(α(n)) — inverse Ackermann, effectively constant', 'O(n)', 'O(1) worst case'], 1,
    'α(n) ≤ 4 for any practical n. Each optimisation alone gives O(log n).', null, 'graphs');

  /* ======================================================================
   * Machine Learning (+13)
   * ==================================================================== */
  C({
    id: 'ml-minmax', cat: 'ml', diff: 'Easy', title: 'Min-Max Scaling', tags: ['ML', 'Coding Round'], fn: 'min_max_scale',
    prompt: `<p>Scale every value to <code>[0, 1]</code>: <code>(x − min) / (max − min)</code>. If all values are equal, return all <code>0.0</code>.</p>
${ex('xs = [2, 4, 6, 10]', '[0.0, 0.25, 0.5, 1.0]')}`,
    starter: `def min_max_scale(xs: list[float]) -> list[float]:
    pass
`,
    solution: `def min_max_scale(xs):
    lo, hi = min(xs), max(xs)
    if hi == lo:
        return [0.0] * len(xs)
    return [(x - lo) / (hi - lo) for x in xs]
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    if n < 6 and rnd.random() < 0.3:
        return [[3.5] * n]
    return [[round(rnd.uniform(-50, 50), 3) for _ in range(n)]]
`,
    compare: 'float',
    examples: [[[2, 4, 6, 10]], [[7, 7, 7]], [[-1, 1]]],
    complexity: { expected: 'O(n)', space: 'O(n)', slope: 1, start: 1024, max: 1 << 17 },
  });

  C({
    id: 'ml-linreg', cat: 'ml', diff: 'Medium', title: 'Fit a Line (Least Squares)', tags: ['ML', 'Interview'], fn: 'fit_line',
    prompt: `<p>Fit <code>y = slope·x + intercept</code> by ordinary least squares and return <code>[slope, intercept]</code>, without NumPy.</p>
<p><code>slope = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)²</code>, <code>intercept = ȳ − slope·x̄</code>. If every x is the same, return <code>[0.0, ȳ]</code>.</p>
${ex('xs = [1,2,3,4], ys = [3,5,7,9]', '[2.0, 1.0]')}`,
    starter: `def fit_line(xs: list[float], ys: list[float]) -> list[float]:
    pass
`,
    solution: `def fit_line(xs, ys):
    n = len(xs)
    mx = sum(xs) / n
    my = sum(ys) / n
    var = sum((x - mx) ** 2 for x in xs)
    if var == 0:
        return [0.0, my]
    cov = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    slope = cov / var
    return [slope, my - slope * mx]
`,
    gen: `def gen(n, rnd):
    n = max(n, 1)
    a, b = rnd.uniform(-5, 5), rnd.uniform(-10, 10)
    xs = [round(rnd.uniform(-10, 10), 2) for _ in range(n)]
    ys = [round(a * x + b + rnd.uniform(-1, 1), 2) for x in xs]
    return [xs, ys]
`,
    compare: 'float',
    examples: [[[1, 2, 3, 4], [3, 5, 7, 9]], [[2, 2, 2], [1, 2, 3]]],
    complexity: { expected: 'O(n)', space: 'O(1)', slope: 1, start: 1024, max: 1 << 16 },
  });

  M('ml', 'Easy', 'Supervised or not?', 'Grouping customers into segments when you have <b>no labels</b> is…',
    ['Supervised classification', 'Unsupervised learning (clustering)', 'Reinforcement learning', 'Regression'], 1,
    'Supervised learning needs a target label for every example. Clustering (k-means, DBSCAN) finds structure without labels.');
  M('ml', 'Easy', 'Why a validation set', 'What is the validation set for?',
    ['Training the final weights', 'Tuning hyperparameters and choosing models without touching the test set', 'Replacing the test set', 'Data augmentation'], 1,
    'Train fits the parameters, validation picks hyperparameters, and test is used once at the end for an unbiased estimate.');
  M('ml', 'Easy', 'Who needs scaling?', 'Which model is <b>least</b> sensitive to feature scaling?',
    ['k-NN', 'SVM with an RBF kernel', 'Decision tree / random forest', 'Logistic regression trained with gradient descent'], 2,
    'Trees split on thresholds of one feature at a time, so rescaling a feature doesn’t change the splits. Distance- and gradient-based models do care about scale.');
  M('ml', 'Medium', 'ROC-AUC', 'An ROC-AUC of 0.5 means…',
    ['A perfect classifier', 'No better than random ranking', 'Predictions are always wrong', '50% accuracy exactly'], 1,
    'AUC is the probability that a random positive is ranked above a random negative. 1.0 is perfect, 0.5 is a coin flip.');
  M('ml', 'Medium', 'k-fold cross-validation', 'Why use 5-fold cross-validation instead of a single train/validation split?',
    ['It trains faster', 'Every sample is used for validation once, giving a lower-variance estimate of performance', 'It removes the need for a test set', 'It prevents overfitting by itself'], 1,
    'You average 5 scores, so the result depends less on one lucky or unlucky split. You still keep a held-out test set.');
  M('ml', 'Medium', 'Encoding categories', 'The feature "city" has values like Pune, Delhi and Goa, with no order. Best default encoding for a linear model?',
    ['Label encoding 0, 1, 2', 'One-hot encoding', 'Drop the column', 'Min-max scaling'], 1,
    'Label encoding invents a fake order (Goa > Delhi?). One-hot gives each city its own binary column. For very many categories, consider target or hashing encoders.');
  M('ml', 'Medium', 'Batch vs SGD', 'Compared with full-batch gradient descent, stochastic or mini-batch gradient descent…',
    ['Computes exact gradients', 'Uses noisy but cheap gradient estimates, so updates are faster and can escape shallow local minima', 'Always converges in fewer epochs', 'Needs no learning rate'], 1,
    'Mini-batches (32–1024 samples) balance noise and GPU efficiency. That is the default in deep learning.');
  M('ml', 'Medium', 'Tree splits', 'How does a classification tree usually choose a split?',
    ['Randomly', 'The split that most reduces impurity (Gini or entropy / information gain)', 'The feature with the largest mean', 'Alphabetically'], 1,
    'It greedily picks, at each node, the feature and threshold that makes the child nodes purest.');
  M('ml', 'Hard', 'PCA', 'What does PCA do?',
    ['Selects the original features with the highest correlation to the label', 'Projects data onto orthogonal directions of maximum variance (unsupervised)', 'Clusters the data', 'Removes outliers'], 1,
    'Principal components are eigenvectors of the covariance matrix. PCA ignores labels, and you should standardise features first.');
  M('ml', 'Hard', 'Oversampling trap', 'Which imbalanced-data practice is <b>wrong</b>?',
    ['Using class weights', 'Applying SMOTE to the whole dataset before the train/test split', 'Using PR-AUC as the metric', 'Stratified splitting'], 1,
    'Synthetic samples built from test points leak into training. Resample only inside the training folds.');
  M('ml', 'Hard', 'Regularisation strength', 'In ridge regression, what happens as you increase λ (the regularisation strength) a lot?',
    ['Variance increases', 'Weights shrink towards 0: lower variance, higher bias, eventually underfitting', 'Training error decreases', 'Nothing'], 1,
    'λ trades fit for simplicity. Tune it with cross-validation.');

  /* ======================================================================
   * AI & LLMs (+13)
   * ==================================================================== */
  C({
    id: 'ai-chunk-text', cat: 'ai', diff: 'Medium', title: 'Chunk Text for RAG', tags: ['AI', 'Coding Round'], fn: 'chunk_words',
    prompt: `<p>Split <code>text</code> into word chunks for embedding. Each chunk has up to <code>size</code> words, and consecutive chunks share <code>overlap</code> words (<code>0 ≤ overlap &lt; size</code>). Chunks start at word 0 and then every <code>size − overlap</code> words. Stop after the chunk that contains the last word. Empty text gives <code>[]</code>.</p>
${ex('text = "a b c d e f g", size = 3, overlap = 1', '["a b c", "c d e", "e f g"]')}`,
    hints: ['words = text.split(); step = size − overlap; stop as soon as i + size ≥ len(words).'],
    starter: `def chunk_words(text: str, size: int, overlap: int) -> list[str]:
    pass
`,
    solution: `def chunk_words(text, size, overlap):
    words = text.split()
    out = []
    step = size - overlap
    i = 0
    while i < len(words):
        out.append(" ".join(words[i:i + size]))
        if i + size >= len(words):
            break
        i += step
    return out
`,
    gen: `def gen(n, rnd):
    vocab = ["rag", "llm", "token", "vector", "embed", "chunk", "query", "doc"]
    words = [rnd.choice(vocab) for _ in range(n)]
    size = rnd.randint(1, 6) if n < 50 else 8
    overlap = rnd.randint(0, size - 1) if n < 50 else 2
    return [" ".join(words), size, overlap]
`,
    examples: [['a b c d e f g', 3, 1], ['one two three', 5, 2], ['', 3, 0]],
    complexity: { expected: 'O(n)', space: 'O(n)', slope: 1, start: 512, max: 1 << 16 },
  });

  M('ai', 'Easy', 'Tokens', 'In LLMs, a "token" is…',
    ['Always one word', 'A chunk of text (word piece, character run or byte sequence) from the tokenizer vocabulary', 'An API key', 'A sentence'], 1,
    'English averages roughly 4 characters per token. Pricing and context limits are counted in tokens, not words.');
  M('ai', 'Easy', 'Context window', 'The "context window" of a model is…',
    ['How many users it can serve', 'The maximum number of tokens (prompt + output) it can attend to in one request', 'Its training data size', 'The temperature range'], 1,
    'Anything outside the window is invisible to the model. RAG and summarisation help fit relevant information into it.');
  M('ai', 'Easy', 'Few-shot prompting', 'Few-shot prompting means…',
    ['Fine-tuning on a few examples', 'Putting a few input→output examples in the prompt so the model copies the pattern', 'Sampling a few times', 'Using a smaller model'], 1,
    'No weights change: it is in-context learning. Choose examples that cover edge cases and the exact output format you want.');
  M('ai', 'Medium', 'Vector search at scale', 'Searching 100M embeddings by brute-force cosine similarity is too slow. What do vector databases usually use?',
    ['B-tree indexes', 'Approximate nearest-neighbour indexes such as HNSW or IVF', 'Full-text inverted indexes only', 'Sorting by vector length'], 1,
    'ANN trades a little recall for big speed-ups. HNSW is a navigable small-world graph; IVF clusters vectors and searches the nearby lists.');
  M('ai', 'Medium', 'Top-p sampling', 'Nucleus (top-p = 0.9) sampling…',
    ['Always picks the single most likely token', 'Samples from the smallest set of tokens whose probabilities add up to 90%', 'Keeps the 90 most likely tokens', 'Sets temperature to 0.9'], 1,
    'The candidate set adapts to the model’s confidence: tiny when it is sure, wider when it is uncertain. Top-k uses a fixed count instead.');
  M('ai', 'Medium', 'RAG or fine-tune?', 'Your bot must answer from company docs that change weekly. Best first approach?',
    ['Fine-tune the model every week', 'RAG: retrieve the current docs at query time and cite them', 'Increase temperature', 'Train a model from scratch'], 1,
    'Fine-tuning teaches style and format but is a poor way to inject changing facts. RAG keeps knowledge fresh and auditable.');
  M('ai', 'Medium', 'Positional information', 'Why do transformers need positional encodings or embeddings (e.g. sinusoidal, RoPE)?',
    ['To reduce memory', 'Self-attention is order-agnostic, so without position signals "dog bites man" = "man bites dog"', 'To normalise logits', 'For tokenisation'], 1,
    'Attention treats tokens as a set. Rotary embeddings (RoPE) encode relative position and are common in modern LLMs.');
  M('ai', 'Medium', 'Tool calling', 'With function/tool calling, the model…',
    ['Executes your code itself', 'Returns a structured request (tool name + JSON arguments); your app runs the tool and sends back the result', 'Browses the web automatically', 'Fine-tunes itself'], 1,
    'The app stays in control. Validate the arguments and treat tool outputs as untrusted input.');
  M('ai', 'Hard', 'KV cache', 'What does the KV cache speed up during generation?',
    ['Tokenisation', 'It stores past keys and values so each new token attends to them without recomputing the whole prefix', 'Training', 'Embedding lookup'], 1,
    'Without it, generating n tokens costs O(n²) recomputation. The cost is memory that grows with sequence length × layers × heads.');
  M('ai', 'Hard', 'Quantisation', 'Quantising model weights from 16-bit to 4-bit mainly…',
    ['Improves accuracy', 'Cuts memory and bandwidth about 4×, usually with a small quality loss', 'Increases the context window', 'Removes the need for a GPU'], 1,
    'Methods like GPTQ, AWQ and NF4 keep quality reasonable. Inference is often memory-bandwidth bound, so it can also get faster.');
  M('ai', 'Hard', 'RLHF', 'What is RLHF used for in chat models?',
    ['Pre-training on raw text', 'Aligning outputs with human preferences via a reward model and policy optimisation', 'Tokenisation', 'Compressing weights'], 1,
    'Humans rank responses, a reward model learns those preferences, and the policy is optimised against it. DPO is a simpler alternative with no explicit RL loop.');
  M('ai', 'Hard', 'LLM-as-judge pitfalls', 'Which bias is a well-known problem when using an LLM to compare two answers?',
    ['It always prefers shorter answers', 'Position bias: favouring whichever answer is shown first (also verbosity and self-preference)', 'It cannot read code', 'It is deterministic'], 1,
    'Mitigate by swapping the order and averaging, using clear rubrics, and spot-checking against human labels.');

  /* ======================================================================
   * Git (+12)
   * ==================================================================== */
  M('git', 'Easy', 'Start a repo', 'Which command turns the current folder into a new Git repository?',
    ['git start', 'git init', 'git clone .', 'git new'], 1, '`git init` creates the hidden .git directory. `git clone` copies an existing remote repository.');
  M('git', 'Easy', 'Staging', 'What does <code>git add file.py</code> do?',
    ['Commits the file', 'Stages the current version of the file for the next commit', 'Pushes it to GitHub', 'Creates a branch'], 1,
    'The index (staging area) lets you build a commit from exactly the changes you choose. `git add -p` stages selected hunks.');
  M('git', 'Easy', 'New branch', 'Create a branch called <code>feature/login</code> and switch to it in one command:',
    ['git branch feature/login', 'git switch -c feature/login', 'git checkout feature/login', 'git merge feature/login'], 1,
    '`git switch -c` (or the older `git checkout -b`) creates and checks out in one step. `git branch name` only creates it.');
  M('git', 'Easy', 'status vs log', 'Which command shows uncommitted and staged changes in your working tree?',
    ['git log', 'git status', 'git show', 'git remote -v'], 1, '`git log` shows commit history. `git diff` (and `git diff --staged`) shows the actual line changes.');
  M('git', 'Medium', 'Conflict markers', 'What does the section between <code>=======</code> and <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt; feature</code> contain?',
    ['Your current branch’s version', 'The incoming changes from the branch being merged (feature)', 'The common ancestor', 'Git’s automatic resolution'], 1,
    'Between <<<<<<< HEAD and ======= is your version, and after it is theirs. Edit to the final content, remove the markers, `git add`, then continue the merge.',
    `<<<<<<< HEAD
timeout = 30
=======
timeout = 60
>>>>>>> feature`);
  M('git', 'Medium', 'Fast-forward', 'When is a merge a "fast-forward"?',
    ['Always', 'When the current branch has no new commits since the other branch diverged, so the pointer just moves ahead', 'When there are conflicts', 'When using --squash'], 1,
    'No merge commit is created. Use `--no-ff` if you want to keep a merge commit for history.');
  M('git', 'Medium', 'Stop tracking a file', 'You added <code>.env</code> to .gitignore, but it was already committed and Git still tracks it. Fix?',
    ['Nothing — .gitignore handles it', 'git rm --cached .env, then commit', 'git reset --hard', 'Delete the repository'], 1,
    '.gitignore only affects untracked files. If the file held secrets, rotate them: they remain in the history.');
  M('git', 'Medium', 'Amend', 'What does <code>git commit --amend</code> do?',
    ['Adds a new commit after the last one', 'Replaces the last commit with a new one (new SHA) that includes your staged changes and/or a new message', 'Reverts the last commit', 'Pushes the commit'], 1,
    'Because it rewrites history, avoid amending commits you have already pushed to a shared branch.');
  M('git', 'Medium', 'Squash before merging', 'How do you combine your last 4 local commits into one?',
    ['git merge --squash HEAD~4', 'git rebase -i HEAD~4 and mark the later commits as "squash"/"fixup"', 'git revert HEAD~4', 'git stash'], 1,
    'Interactive rebase can reorder, edit, squash or drop commits. Only do it on commits that are not yet shared.');
  M('git', 'Hard', 'Detached HEAD', 'After <code>git checkout a1b2c3d</code> you are in "detached HEAD" and made 2 commits. How do you keep them?',
    ['They are saved automatically on main', 'Create a branch there: git switch -c rescue (or git branch rescue)', 'git push', 'git stash pop'], 1,
    'Commits on a detached HEAD belong to no branch and will eventually be garbage collected. Before that you can still find them with `git reflog`.');
  M('git', 'Hard', 'reset modes', 'After <code>git reset --mixed HEAD~1</code>, where are the changes from the undone commit?',
    ['Deleted', 'In the working tree, unstaged', 'Staged', 'In the stash'], 1,
    '--soft keeps them staged, --mixed (the default) keeps them unstaged, and --hard discards them.');
  M('git', 'Hard', 'Three-way merge', 'A three-way merge uses which three versions?',
    ['main, develop and the release branch', 'The two branch tips plus their merge base (common ancestor)', 'The last three commits', 'Local, remote and stash'], 1,
    'Comparing each side with the merge base tells Git who changed what. A conflict happens only when both sides changed the same lines differently.');

  /* ======================================================================
   * Docker (+13)
   * ==================================================================== */
  M('docker', 'Easy', 'List containers', 'Which command lists <b>all</b> containers, including stopped ones?',
    ['docker ps', 'docker ps -a', 'docker images', 'docker list'], 1, '`docker ps` shows only running containers. `docker images` lists images, not containers.');
  M('docker', 'Easy', 'Detached mode', 'What does <code>-d</code> do in <code>docker run -d nginx</code>?',
    ['Deletes the container on exit', 'Runs the container in the background (detached)', 'Enables debug mode', 'Downloads only'], 1,
    'Use `docker logs -f <id>` to follow its output. `--rm` is the flag that removes the container when it exits.');
  M('docker', 'Easy', 'FROM', 'What does the <code>FROM</code> line in a Dockerfile set?',
    ['The maintainer', 'The base image the build starts from', 'The exposed port', 'The working directory'], 1,
    'Every image builds on a base, such as python:3.12-slim. Multi-stage builds use several FROM lines.');
  M('docker', 'Easy', 'Port mapping', 'In <code>docker run -p 8080:80 nginx</code>, which number is the host port?',
    ['80', '8080', 'Both', 'Neither'], 1,
    'The format is HOST:CONTAINER. Browse to localhost:8080 to reach nginx listening on port 80 inside the container.');
  M('docker', 'Medium', 'Shell into a container', 'How do you open an interactive shell in a <b>running</b> container named <code>api</code>?',
    ['docker run -it api sh', 'docker exec -it api sh', 'docker attach api --shell', 'docker start -i api'], 1,
    '`docker run` would start a new container. `exec` runs a new process inside the existing one.');
  M('docker', 'Medium', 'COPY vs ADD', 'Why do best practices prefer <code>COPY</code> over <code>ADD</code>?',
    ['COPY is faster', 'ADD also fetches URLs and auto-extracts tar files, which is surprising behaviour; COPY only copies', 'ADD is deprecated', 'COPY compresses files'], 1,
    'Use ADD only when you really want local tar auto-extraction. For downloads, use RUN curl so you can verify checksums.');
  M('docker', 'Medium', 'ARG vs ENV', 'Which is true?',
    ['ARG values are available in the running container', 'ARG exists only at build time; ENV persists into the running container', 'They are identical', 'ENV is only for secrets'], 1,
    'Never pass secrets with ARG or ENV: they show up in image history. Use BuildKit secret mounts instead.');
  M('docker', 'Medium', 'HEALTHCHECK', 'What does a Dockerfile <code>HEALTHCHECK</code> provide?',
    ['Automatic restarts in plain Docker', 'A command whose result marks the container healthy or unhealthy, which orchestrators and compose can act on', 'CPU limits', 'Log rotation'], 1,
    'Compose `depends_on: condition: service_healthy` uses it. Kubernetes uses its own probes instead.');
  M('docker', 'Medium', 'Reading logs', 'How do you stream the logs of container <code>web</code> live?',
    ['docker logs web --live', 'docker logs -f web', 'docker tail web', 'docker inspect web'], 1,
    'Add `--since 10m` or `--tail 100` to limit output. Apps should log to stdout and stderr so Docker can collect it.');
  M('docker', 'Medium', 'One layer for apt', 'Why write <code>RUN apt-get update &amp;&amp; apt-get install -y curl</code> as a single RUN?',
    ['It is required syntax', 'Separate RUNs can cache a stale "update" layer while the install changes, causing old or missing packages', 'It is faster to type', 'It disables caching'], 1,
    'Also add `rm -rf /var/lib/apt/lists/*` in the same layer to keep the image small.');
  M('docker', 'Hard', 'Non-root containers', 'Why add <code>USER app</code> (non-root) to a Dockerfile?',
    ['It is faster', 'If the app is compromised, the attacker has fewer privileges inside the container and less chance to escape to the host', 'Docker requires it', 'It reduces image size'], 1,
    'Containers share the host kernel, so root in a container is closer to host root than many people expect. Combine with read-only filesystems and dropped capabilities.');
  M('docker', 'Hard', 'Alpine gotcha', 'A Python service with native wheels builds slowly or breaks on <code>python:3.12-alpine</code>. Likely reason?',
    ['Alpine has no Python', 'Alpine uses musl instead of glibc, so many prebuilt wheels don’t apply and must compile from source', 'Alpine blocks networking', 'Alpine images are larger'], 1,
    'For Python, -slim (Debian) images are often the better trade-off. Distroless is another option for small runtime images.');
  M('docker', 'Hard', 'Image tags in production', 'Why is deploying <code>myapp:latest</code> risky?',
    ['latest is slower', 'It is a mutable tag: you can’t tell or reproduce exactly which build is running, and rollbacks become guesswork', 'It is not allowed in Kubernetes', 'It skips layer caching'], 1,
    'Deploy immutable tags (git SHA or semver) or pin by digest (@sha256:…).');

  /* ======================================================================
   * Backend (+14)
   * ==================================================================== */
  C({
    id: 'be-parse-query', cat: 'backend', diff: 'Easy', title: 'Parse a Query String', tags: ['Backend', 'Coding Round'], fn: 'parse_query',
    prompt: `<p>Parse a URL query string into a dict mapping each key to the <b>list</b> of its values, in order. Split pairs on <code>&amp;</code> and each pair on its first <code>=</code>. Decode <code>+</code> as a space and <code>%XX</code> escapes. A key with no <code>=</code> gets the value <code>""</code>. Skip empty pieces.</p>
${ex('qs = "tag=py&tag=dsa&q=hello+world"', '{"tag": ["py", "dsa"], "q": ["hello world"]}')}`,
    hints: ['urllib.parse.unquote_plus decodes a piece. (parse_qs with keep_blank_values=True does the whole job — but try it by hand first.)'],
    starter: `def parse_query(qs: str) -> dict[str, list[str]]:
    pass
`,
    solution: `def parse_query(qs):
    from urllib.parse import parse_qs
    return parse_qs(qs, keep_blank_values=True)
`,
    gen: `def gen(n, rnd):
    keys = ["a", "tag", "q", "page", "x y"]
    vals = ["1", "py", "hello world", "50%", "a+b", "", "x&y"]
    from urllib.parse import quote_plus
    parts = []
    for _ in range(rnd.randint(0, 5)):
        k = quote_plus(rnd.choice(keys))
        if rnd.random() < 0.15:
            parts.append(k)
        else:
            parts.append(k + "=" + quote_plus(rnd.choice(vals)))
    if parts and rnd.random() < 0.2:
        parts.insert(rnd.randrange(len(parts)), "")
    return ["&".join(parts)]
`,
    hidden: 30,
    examples: [['tag=py&tag=dsa&q=hello+world'], ['debug&page=2'], ['']],
  });

  C({
    id: 'be-token-bucket', cat: 'backend', diff: 'Medium', title: 'Token Bucket Rate Limiter', tags: ['Backend', 'Interview'], fn: 'token_bucket',
    prompt: `<p>A token bucket holds at most <code>capacity</code> tokens and starts <b>full</b> at time 0. It refills <code>rate</code> tokens per second, never going above capacity. Requests arrive at non-decreasing integer <code>times</code>, and each one is allowed if a token is available (which it then uses). Return a list of booleans.</p>
${ex('capacity = 2, rate = 1, times = [0,0,0,1,1,3]', '[True, True, False, True, False, True]')}`,
    hints: ['Track tokens and the time of the last refill. On each request: tokens = min(capacity, tokens + (t − last) × rate).'],
    starter: `def token_bucket(capacity: int, rate: int, times: list[int]) -> list[bool]:
    pass
`,
    solution: `def token_bucket(capacity, rate, times):
    tokens, last, out = capacity, 0, []
    for t in times:
        tokens = min(capacity, tokens + (t - last) * rate)
        last = t
        if tokens >= 1:
            tokens -= 1
            out.append(True)
        else:
            out.append(False)
    return out
`,
    gen: `def gen(n, rnd):
    t = 0
    times = []
    for _ in range(n):
        t += rnd.randint(0, 2)
        times.append(t)
    return [rnd.randint(1, 5), rnd.randint(0, 2), times]
`,
    examples: [[2, 1, [0, 0, 0, 1, 1, 3]], [1, 0, [0, 5, 9]]],
    complexity: { expected: 'O(n)', space: 'O(1) extra', slope: 1, start: 512, max: 1 << 16 },
  });

  M('backend', 'Easy', '201 Created', 'A successful <code>POST /users</code> that creates a user should usually return…',
    ['200 OK', '201 Created (often with a Location header)', '204 No Content', '302 Found'], 1,
    '201 signals that a new resource exists. 204 suits successful requests that return no body, such as many DELETEs.');
  M('backend', 'Easy', 'Path vs query params', 'Which URL design is most conventional for "page 2 of user 42’s orders"?',
    ['/getOrders?user=42&page=2', '/users/42/orders?page=2', '/orders/page/2/user/42', '/users?id=42&orders=true&page=2'], 1,
    'Path segments identify resources (plural nouns). Query parameters filter, sort and paginate them.');
  M('backend', 'Easy', '4xx vs 5xx', 'A request fails because of a bug that throws an unhandled exception on the server. Correct status family?',
    ['4xx', '5xx', '3xx', '2xx'], 1, '4xx means the client must change something. 5xx means the server failed. Monitoring and SLOs usually count 5xx as errors.');
  M('backend', 'Medium', 'ETags', 'The client sends <code>If-None-Match: "abc"</code> and the resource hasn’t changed. The server should reply…',
    ['200 with the full body', '304 Not Modified with no body', '412', '404'], 1,
    'ETags enable cheap revalidation. `If-Match` on writes gives optimistic concurrency control (412 if stale).');
  M('backend', 'Medium', 'Webhooks vs polling', 'Why do payment providers use webhooks instead of having you poll for status?',
    ['Webhooks are synchronous', 'The provider pushes events when they happen: lower latency and far fewer wasted requests', 'Polling is insecure', 'Webhooks need no verification'], 1,
    'Verify webhook signatures, respond quickly (queue the work), and make the handlers idempotent because deliveries can repeat.');
  M('backend', 'Medium', 'Connection pooling', 'What does a database connection pool improve?',
    ['Query plans', 'It reuses open connections instead of paying TCP/TLS/auth setup on every request, and caps how many connections the DB sees', 'Index usage', 'Data consistency'], 1,
    'Size pools so total connections across all app instances stay under the DB limit. PgBouncer helps at scale.');
  M('backend', 'Medium', 'Optimistic locking', 'Two admins edit the same product. How does a <code>version</code> column prevent lost updates?',
    ['It locks the table', 'UPDATE … SET …, version = version + 1 WHERE id = ? AND version = ? — if 0 rows change, someone else won; retry or report', 'It sorts the writes', 'It is only for auditing'], 1,
    'Optimistic locking suits low-contention cases. Pessimistic `SELECT … FOR UPDATE` locks rows up front.');
  M('backend', 'Medium', 'At-least-once delivery', 'Your queue guarantees at-least-once delivery. What must consumers be?',
    ['Fast', 'Idempotent — processing the same message twice has the same effect as once', 'Single-threaded', 'Stateless only'], 1,
    'Store processed message IDs or use natural idempotency keys (upserts). Exactly-once is usually approximated this way.');
  M('backend', 'Medium', 'Storing passwords', 'How should passwords be stored?',
    ['Encrypted with AES', 'Hashed with a slow, salted password hash (bcrypt, scrypt or Argon2)', 'SHA-256 once', 'Base64'], 1,
    'Encryption is reversible. Fast hashes are brute-forced on GPUs. Password hashes are deliberately slow and per-user salted — this app uses scrypt.');
  M('backend', 'Hard', 'Overselling stock', 'Two requests both read stock = 1, both see stock > 0, and both sell. Which fix is correct?',
    ['Add a sleep', 'An atomic conditional update: UPDATE items SET stock = stock − 1 WHERE id = ? AND stock > 0, and check the affected row count', 'Read twice', 'Cache the stock'], 1,
    'Check-then-act across separate statements is a race. Make the check part of the write, or lock the row.');
  M('backend', 'Hard', 'Sagas', 'An order spans payment, inventory and shipping services. How do you keep them consistent without a distributed transaction?',
    ['Two-phase commit everywhere', 'A saga: a sequence of local transactions with compensating actions (refund, release stock) on failure', 'One shared database', 'Retry forever'], 1,
    'Sagas are orchestrated (a central coordinator) or choreographed (events). The outbox pattern makes event publishing reliable.');
  M('backend', 'Hard', 'Cache stampede', 'A hot cache key expires and 5,000 requests hit the database at once. Mitigations?',
    ['Disable caching', 'Request coalescing (single-flight lock), early or probabilistic refresh, and jittered TTLs', 'Bigger timeouts', 'More indexes'], 1,
    'Only one request should rebuild the value while others wait or get slightly stale data. Jitter prevents many keys expiring together.');

  /* ======================================================================
   * CI/CD (+13)
   * ==================================================================== */
  M('cicd', 'Easy', 'Artifacts', 'In a pipeline, a build "artifact" is…',
    ['A failing test', 'The output of a build step (binary, wheel, Docker image, report) passed to later stages or stored', 'A git tag', 'An environment variable'], 1,
    'Upload artifacts once and download them in later jobs, so you don’t rebuild in every stage.');
  M('cicd', 'Easy', 'Test layers', 'Which tests should run on every push because they are fastest?',
    ['End-to-end browser tests', 'Unit tests', 'Load tests', 'Manual QA'], 1,
    'Test pyramid: many fast unit tests, fewer integration tests, very few slow E2E tests.');
  M('cicd', 'Easy', 'Workflow triggers', 'In GitHub Actions, which key decides <b>when</b> a workflow runs?',
    ['jobs', 'on', 'runs-on', 'steps'], 1,
    'e.g. `on: [push, pull_request]`, `on: schedule`, or `workflow_dispatch` for manual runs.');
  M('cicd', 'Easy', 'Rollback', 'A rollback means…',
    ['Deleting the repository', 'Returning production to the previous known-good version', 'Re-running the tests', 'Reverting the database to empty'], 1,
    'Fast rollbacks rely on immutable versioned artifacts and backward-compatible database migrations.');
  M('cicd', 'Medium', 'Matrix builds', 'What does a matrix strategy do?',
    ['Runs jobs serially', 'Runs the same job across combinations, e.g. Python 3.11/3.12/3.13 × ubuntu/macos', 'Encrypts secrets', 'Deploys to every environment at once'], 1,
    'It catches version- and OS-specific bugs. Use `fail-fast: false` when you want every combination’s result.');
  M('cicd', 'Medium', 'Manual approval', 'How do you require a human to approve deploys to production in GitHub Actions?',
    ['Comment in the PR', 'Use a protected environment with required reviewers', 'Add `sleep 3600`', 'Use a cron trigger'], 1,
    'Environments can also restrict branches and hold environment-scoped secrets.');
  M('cicd', 'Medium', 'Flaky tests', 'A test fails about 1 run in 20 for no code reason. Best practice?',
    ['Delete it', 'Quarantine it, track it, and fix the root cause (timing, shared state, network) — don’t blindly auto-retry forever', 'Ignore CI failures', 'Run CI less often'], 1,
    'Flakiness teaches people to ignore red builds. Common causes are sleeps, test order dependence and real network calls.');
  M('cicd', 'Medium', 'SemVer', 'A release removes a public API endpoint. Under semantic versioning, 2.4.1 becomes…',
    ['2.4.2', '2.5.0', '3.0.0', '2.4.1-rc'], 2,
    'Breaking change → MAJOR, new backward-compatible feature → MINOR, bug fix → PATCH.');
  M('cicd', 'Medium', 'Shift-left security', 'Which belongs in the CI pipeline as a "shift-left" security step?',
    ['Annual pen-test only', 'SAST, dependency vulnerability scanning and secret scanning on every PR', 'Production firewall rules', 'Manual code printing'], 1,
    'Catching issues before merge is far cheaper than finding them in production. Examples: CodeQL, Dependabot, gitleaks, Trivy.');
  M('cicd', 'Medium', 'Caching vs artifacts', 'What is the difference between a CI cache and an artifact?',
    ['None', 'A cache speeds up future runs (e.g. ~/.cache/pip) and may be missing; an artifact is the output of this run that you rely on', 'Artifacts are always faster', 'Caches are deployed'], 1,
    'Never depend on a cache being there for correctness.');
  M('cicd', 'Hard', 'Zero-downtime migrations', 'You need to rename a DB column without downtime while old and new app versions run together. Pattern?',
    ['Rename it in one migration', 'Expand–contract: add the new column, write to both, backfill, switch reads, then drop the old column in a later release', 'Stop the app', 'Use a NoSQL database'], 1,
    'Each step stays compatible with the app version running next to it, so rollouts and rollbacks are safe.');
  M('cicd', 'Hard', 'GitOps', 'In GitOps (e.g. Argo CD or Flux), how do changes reach the cluster?',
    ['CI runs kubectl apply with admin credentials', 'An in-cluster agent pulls the desired state from Git and continuously reconciles it', 'Engineers SSH in', 'Helm on laptops'], 1,
    'Git becomes the audit log and the rollback mechanism, and CI no longer needs cluster credentials.');
  M('cicd', 'Hard', 'Pinning actions', 'Why pin third-party GitHub Actions to a full commit SHA instead of <code>@v3</code>?',
    ['It is faster', 'Tags can be moved; a compromised action could swap in malicious code that runs with your secrets', 'SHAs are shorter', 'GitHub requires it'], 1,
    'Supply-chain attacks on popular actions have happened. Pin the SHA and let Dependabot propose updates.');

  /* ======================================================================
   * System Design (+13)
   * ==================================================================== */
  M('design', 'Easy', 'Vertical vs horizontal', 'Moving your database to a machine with more CPU and RAM is…',
    ['Horizontal scaling', 'Vertical scaling (scale up)', 'Sharding', 'Caching'], 1,
    'Vertical scaling is simple but has a ceiling and a single point of failure. Horizontal scaling adds machines.');
  M('design', 'Easy', 'Latency vs throughput', 'Which pair is correct?',
    ['Latency = requests per second; throughput = time per request', 'Latency = time for one request; throughput = how many requests per unit of time', 'They are the same', 'Both measure errors'], 1,
    'Batching can raise throughput while hurting latency. Track p50, p95 and p99 latency, not just averages.');
  M('design', 'Easy', 'Reverse proxy', 'A reverse proxy such as nginx in front of app servers commonly provides…',
    ['Client-side caching', 'TLS termination, load balancing, compression and request routing', 'A database', 'DNS'], 1,
    'Clients talk to the proxy, and the proxy forwards to backends. A forward proxy sits on the client side instead.');
  M('design', 'Easy', 'Cache hit ratio', 'A cache hit ratio of 0.95 means…',
    ['95% of requests miss', '95% of reads are served from the cache', 'The cache is 95% full', 'The TTL is 95 seconds'], 1,
    'Even going from 95% to 99% cuts backend load by 5× for cacheable reads.');
  M('design', 'Medium', 'Write-through vs write-back', 'Which is correct?',
    ['Write-back writes to the DB first', 'Write-through updates the cache and DB together; write-back updates the cache and flushes to the DB later (faster, with risk of data loss)', 'They are identical', 'Write-through never uses a DB'], 1,
    'Write-back suits high write rates that can tolerate some loss. Cache-aside is the most common pattern for reads.');
  M('design', 'Medium', 'Queue vs pub/sub', 'You want <b>each</b> event processed by email, analytics and search services independently. Use…',
    ['A single work queue', 'Pub/sub (topic with multiple subscriptions or consumer groups)', 'A cron job', 'A shared table'], 1,
    'A work queue delivers each message to one consumer. Pub/sub fans out to every subscriber. Kafka consumer groups do both.');
  M('design', 'Medium', 'Bloom filter', 'A Bloom filter can tell you…',
    ['Exactly which items are in a set', '"Definitely not present" or "possibly present", using very little memory', 'The count of each item', 'The sorted order'], 1,
    'There are no false negatives, only tunable false positives. It is used to skip disk lookups (LSM trees) and check username availability.');
  M('design', 'Medium', 'Read-heavy scaling', 'A product catalogue has 100:1 reads to writes and the DB CPU is maxed. First moves?',
    ['Shard immediately', 'Add a cache (Redis/CDN) and read replicas', 'Switch to a graph DB', 'Increase the write timeout'], 1,
    'Cheap wins first. Replicas add replication lag, so read-your-own-writes cases may need the primary.');
  M('design', 'Medium', 'Where to rate-limit', 'Where is rate limiting usually enforced in a microservice architecture?',
    ['In every database', 'At the edge: API gateway or load balancer, backed by a shared store like Redis', 'In the browser only', 'In the CDN logs'], 1,
    'Limit per API key, user or IP with token-bucket or sliding-window counters. Return 429 with a Retry-After header.');
  M('design', 'Hard', 'Celebrity fan-out', 'For a news feed, why do systems mix fan-out-on-write and fan-out-on-read?',
    ['To save bandwidth', 'Pushing a celebrity’s post into 50M inboxes is too expensive, so their posts are merged at read time while normal users’ posts are pre-pushed', 'For security', 'Because SQL can’t join'], 1,
    'The hybrid approach balances write amplification against read latency.');
  M('design', 'Hard', 'Consensus', 'Raft or Paxos are used to…',
    ['Compress logs', 'Get a cluster to agree on a replicated log or leader despite node failures (with a majority quorum)', 'Encrypt traffic', 'Shard data'], 1,
    'etcd, Consul and ZooKeeper-style systems rely on consensus. A 5-node cluster tolerates 2 failures.');
  M('design', 'Hard', 'Multi-region writes', 'With active-active writes in two regions, what must you design for?',
    ['Nothing special', 'Conflicting concurrent updates — resolve with last-write-wins, CRDTs, or by routing each record’s writes to a home region', 'Higher single-region latency only', 'Fewer backups'], 1,
    'Physics (cross-region RTT) makes synchronous global consistency slow, so most designs accept and resolve conflicts.');
  M('design', 'Hard', 'Unique IDs at scale', 'Why do systems use Snowflake-style IDs (timestamp + machine + sequence) instead of DB auto-increment?',
    ['They are shorter', 'They can be generated independently on many machines without coordination and are roughly time-sortable', 'They are secret', 'Auto-increment is not allowed in SQL'], 1,
    'A single auto-increment counter becomes a bottleneck and single point of failure across shards. UUIDv7 is another time-ordered option.');

  /* ======================================================================
   * Databases & SQL (+15)
   * ==================================================================== */
  const USERS_SCHEMA = 'CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT);\n';
  const USERS_A = USERS_SCHEMA + "INSERT INTO users VALUES (1,'a@x.com'),(2,'b@x.com'),(3,'a@x.com'),(4,'c@x.com'),(5,'b@x.com'),(6,'a@x.com');\n";
  const USERS_B = USERS_SCHEMA + "INSERT INTO users VALUES (1,'z@y.io'),(2,'q@y.io');\n";
  const USERS_C = USERS_SCHEMA + "INSERT INTO users VALUES (1,'m@y.io'),(2,'m@y.io'),(3,'n@y.io');\n";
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
    id: 'sql-dup-emails', diff: 'Easy', title: 'Duplicate Emails',
    prompt: `<p>Return every <code>email</code> that appears more than once in <code>users</code> (each email once, any order).</p>
<pre class="schema">users(id, email)

-- sample
(1,'a@x.com') (2,'b@x.com') (3,'a@x.com') (4,'c@x.com') (5,'b@x.com') (6,'a@x.com')</pre>`,
    starter: `-- SQLite\nSELECT\n`,
    solution: 'SELECT email FROM users GROUP BY email HAVING COUNT(*) > 1;',
    datasets: [USERS_A, USERS_B, USERS_C], ordered: false,
    hints: ['GROUP BY email, then keep groups with HAVING COUNT(*) > 1.'],
  });
  SQL({
    id: 'sql-customer-spend', diff: 'Medium', title: 'Total Spend per Customer',
    prompt: `<p>Return every customer's <code>name</code> and <code>total</code> amount spent, using <b>0</b> for customers with no orders. Order by <code>total</code> descending, then <code>name</code> ascending.</p>${ORD_DOC}`,
    starter: `-- SQLite\nSELECT\n`,
    solution: `SELECT c.name, COALESCE(SUM(o.amount), 0) AS total
FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY total DESC, c.name ASC;`,
    datasets: [ORD_A, ORD_B], ordered: true,
    hints: ['A LEFT JOIN keeps customers without orders. SUM over no rows is NULL, so wrap it in COALESCE(…, 0).'],
  });
  SQL({
    id: 'sql-first-order', diff: 'Hard', title: "Each Customer's First Order",
    prompt: `<p>For every customer who has ordered, return <code>name, order_date, amount</code> of their <b>first</b> order (earliest date; if several orders share that date, the lowest order <code>id</code>). Order by <code>name</code>.</p>${ORD_DOC}`,
    starter: `-- SQLite (window functions are supported)\nSELECT\n`,
    solution: `SELECT name, order_date, amount FROM (
  SELECT c.name, o.order_date, o.amount,
         ROW_NUMBER() OVER (PARTITION BY o.customer_id ORDER BY o.order_date, o.id) AS rn
  FROM orders o JOIN customers c ON c.id = o.customer_id
) WHERE rn = 1
ORDER BY name;`,
    datasets: [ORD_A, ORD_B], ordered: true,
    hints: ['ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, id), then keep rn = 1.'],
  });

  M('db', 'Easy', 'Primary key', 'A PRIMARY KEY guarantees…',
    ['Fast full-table scans', 'Each row is uniquely identified and the key is NOT NULL', 'Sorted output from every query', 'Encryption'], 1,
    'Databases also build an index on it automatically. Prefer stable, meaningless surrogate keys for most tables.');
  M('db', 'Easy', 'COUNT(*) vs COUNT(col)', 'The <code>phone</code> column has 10 rows, 3 of them NULL. <code>COUNT(phone)</code> returns…',
    ['10', '7', '3', 'NULL'], 1, 'COUNT(*) counts rows, while COUNT(col) counts non-NULL values. Most aggregates skip NULLs.');
  M('db', 'Easy', 'INNER JOIN', 'An INNER JOIN between customers and orders returns…',
    ['All customers', 'Only rows where a customer has a matching order', 'All orders including ones with unknown customers', 'A cross product'], 1,
    'Use LEFT JOIN to keep unmatched rows from the left table.');
  M('db', 'Easy', 'Distinct values', 'Which query returns each city once?',
    ['SELECT city FROM customers', 'SELECT DISTINCT city FROM customers', 'SELECT UNIQUE(city) FROM customers', 'SELECT city FROM customers LIMIT 1'], 1,
    'GROUP BY city also works and lets you add aggregates such as COUNT(*).');
  M('db', 'Medium', 'NULL comparisons', 'Why does <code>WHERE manager_id = NULL</code> return no rows?',
    ['It is a syntax error', 'Any comparison with NULL is UNKNOWN, not TRUE; use IS NULL', 'NULL equals 0', 'Indexes skip NULLs'], 1,
    'SQL uses three-valued logic. NOT IN with a subquery that contains NULL is a classic bug for the same reason.');
  M('db', 'Medium', 'UNION vs UNION ALL', 'Which is true?',
    ['UNION ALL removes duplicates', 'UNION removes duplicates (extra sort/hash work); UNION ALL keeps every row and is cheaper', 'They are identical', 'UNION requires the same table'], 1,
    'Use UNION ALL unless you actually need de-duplication.');
  M('db', 'Medium', 'Covering index', 'A "covering index" for a query is one that…',
    ['Covers every table', 'Contains all the columns the query needs, so the DB answers from the index without reading table rows', 'Is on the primary key', 'Has no NULLs'], 1,
    'Index-only scans save random I/O. The trade-off is a bigger index and slower writes.');
  M('db', 'Medium', 'ON DELETE CASCADE', '<code>orders.customer_id</code> references customers with <code>ON DELETE CASCADE</code>. Deleting a customer…',
    ['Fails', 'Also deletes that customer’s orders', 'Sets their orders’ customer_id to NULL', 'Does nothing to orders'], 1,
    'SET NULL and RESTRICT are the alternatives. Use CASCADE deliberately: one DELETE can remove a lot of data.');
  M('db', 'Medium', 'Reading EXPLAIN', '<code>EXPLAIN</code> shows a full table scan on a 50M-row table for <code>WHERE email = ?</code>. Usual fix?',
    ['Add more RAM', 'Add an index on email (unique if appropriate)', 'Use SELECT *', 'Run VACUUM'], 1,
    'Also check for functions on the column (`LOWER(email)`) that prevent index use. Use an expression index if needed.');
  M('db', 'Hard', 'MVCC', 'How does MVCC (e.g. in PostgreSQL) let readers avoid blocking writers?',
    ['By locking every row', 'Writers create new row versions; each transaction reads the snapshot that was valid for it', 'By disabling transactions', 'By using a single thread'], 1,
    'Old versions are cleaned up later (VACUUM). Long-running transactions keep old versions alive and bloat tables.');
  M('db', 'Hard', 'Write skew', 'Two doctors are on call. Each transaction checks "at least 2 on call" and then removes itself. Both commit, and 0 are on call. This anomaly is…',
    ['Dirty read', 'Write skew (possible under snapshot isolation)', 'Lost update', 'Phantom insert only'], 1,
    'Each transaction read a consistent snapshot but wrote different rows. Prevent it with SERIALIZABLE or SELECT … FOR UPDATE on the rows checked.');
  M('db', 'Hard', 'Cross-shard queries', 'After sharding users by user_id, what gets harder?',
    ['Single-user lookups', 'Joins and transactions across shards, and global queries such as "top 10 users by spend"', 'Inserts', 'Backups of one shard'], 1,
    'Design shard keys around access patterns. Use denormalised read models or analytics warehouses for global queries.');

  /* ======================================================================
   * DevOps (+15)
   * ==================================================================== */
  C({
    id: 'devops-disk-alert', cat: 'devops', diff: 'Easy', title: 'Disk Usage Alert', tags: ['DevOps', 'Coding Round'], fn: 'disk_alerts',
    prompt: `<p><code>lines</code> is <code>df -h</code> output: a header line, then <code>Filesystem Size Used Avail Use% Mounted</code> columns. Return the mount points whose <code>Use%</code> is at least <code>threshold</code>, sorted by usage descending, then mount point ascending.</p>
${ex('lines = ["Filesystem Size Used Avail Use% Mounted on", "/dev/sda1 50G 46G 4G 92% /", "/dev/sdb1 100G 20G 80G 20% /data", "tmpfs 2G 1.7G 0.3G 85% /run"], threshold = 80', '["/", "/run"]')}`,
    starter: `def disk_alerts(lines: list[str], threshold: int) -> list[str]:
    pass
`,
    solution: `def disk_alerts(lines, threshold):
    rows = []
    for line in lines[1:]:
        parts = line.split()
        if len(parts) < 6:
            continue
        use = int(parts[4].rstrip("%"))
        if use >= threshold:
            rows.append((-use, parts[5]))
    return [m for _, m in sorted(rows)]
`,
    gen: `def gen(n, rnd):
    mounts = ["/", "/data", "/var", "/run", "/home", "/boot", "/tmp", "/srv"]
    lines = ["Filesystem Size Used Avail Use% Mounted on"]
    for i in range(n):
        use = rnd.randint(0, 100)
        lines.append("/dev/sd%d 100G %dG %dG %d%% %s" % (i, use, 100 - use, use, mounts[i % len(mounts)] + ("" if i < len(mounts) else str(i))))
    return [lines, rnd.choice([50, 80, 90])]
`,
    examples: [[['Filesystem Size Used Avail Use% Mounted on', '/dev/sda1 50G 46G 4G 92% /', '/dev/sdb1 100G 20G 80G 20% /data', 'tmpfs 2G 1.7G 0.3G 85% /run'], 80]],
    complexity: { expected: 'O(n log n)', space: 'O(n)', slope: 1, start: 512, max: 1 << 15 },
  });

  M('devops', 'Easy', 'Container vs VM', 'Compared with a virtual machine, a container…',
    ['Includes its own kernel', 'Shares the host kernel and isolates processes with namespaces and cgroups, so it starts in milliseconds', 'Is always more secure', 'Needs a hypervisor'], 1,
    'VMs give stronger isolation with their own kernel. Containers are lighter and faster.');
  M('devops', 'Easy', 'Follow a log', 'Which command shows new lines of <code>/var/log/app.log</code> as they are written?',
    ['cat /var/log/app.log', 'tail -f /var/log/app.log', 'head /var/log/app.log', 'less -n app.log'], 1,
    '`journalctl -u myservice -f` does the same for systemd services.');
  M('devops', 'Easy', 'kubectl basics', 'Which command lists pods in the <code>prod</code> namespace?',
    ['kubectl pods prod', 'kubectl get pods -n prod', 'kubectl list prod', 'docker ps -n prod'], 1,
    'Add `-o wide` for node and IP, or `-w` to watch changes live.');
  M('devops', 'Easy', 'Config in env vars', 'The Twelve-Factor App says configuration such as DB URLs should live in…',
    ['The code', 'Environment variables (or injected config), separate from the build', 'Git commit messages', 'The Docker image tag'], 1,
    'The same artifact then runs in every environment. Secrets come from a secret manager, not the repository.');
  M('devops', 'Medium', 'Deployment vs StatefulSet', 'When do you choose a StatefulSet over a Deployment in Kubernetes?',
    ['Always', 'For pods that need stable network identities and their own persistent volumes, e.g. databases and Kafka', 'For stateless web APIs', 'Only for cron jobs'], 1,
    'StatefulSet pods are named web-0, web-1… and keep their volume claims across restarts.');
  M('devops', 'Medium', 'ConfigMap vs Secret', 'Which is true?',
    ['Secrets are strongly encrypted by default everywhere', 'Secrets are for sensitive data but are only base64-encoded by default — enable encryption at rest and RBAC', 'ConfigMaps are for passwords', 'They are identical'], 1,
    'Many teams use external secret managers (Vault, cloud KMS) synced in with the External Secrets operator.');
  M('devops', 'Medium', 'Idempotent automation', 'Why should Ansible/Terraform runs be idempotent?',
    ['To be faster', 'Running them again converges to the same state without duplicating changes, so re-runs are safe', 'It is required by Linux', 'To use less memory'], 1,
    'Prefer declarative modules ("package: state=present") over raw shell commands that change things every time.');
  M('devops', 'Medium', 'Prometheus model', 'How does Prometheus usually collect metrics?',
    ['Apps push to it', 'It pulls (scrapes) a /metrics HTTP endpoint on each target at an interval', 'From log files', 'Via SNMP only'], 1,
    'The Pushgateway exists for short-lived batch jobs. Alertmanager handles routing and deduplicating alerts.');
  M('devops', 'Medium', 'systemd', 'What is the difference between <code>systemctl start app</code> and <code>systemctl enable app</code>?',
    ['None', 'start runs it now; enable makes it start automatically at boot', 'enable runs it now only', 'start installs it'], 1,
    '`systemctl enable --now app` does both.');
  M('devops', 'Medium', 'Load average', 'On a 4-core server, a 1-minute load average of 12 suggests…',
    ['The server is idle', 'Heavy oversubscription — about 3× more runnable or waiting tasks than cores', 'Exactly 12% CPU', 'Disk is full'], 1,
    'On Linux, load also counts tasks blocked on I/O. Check `top`/`htop`, `vmstat` and `iostat` to see whether CPU or I/O is the cause.');
  M('devops', 'Hard', 'Exit code 137', 'A pod keeps restarting with <code>OOMKilled</code> / exit code 137. What does that mean?',
    ['A segfault', 'The container exceeded its memory limit and the kernel killed it with SIGKILL (128 + 9)', 'A failed liveness probe only', 'A network timeout'], 1,
    'Raise the memory limit, fix the leak, or tune runtime heap settings (JVM -Xmx, Node --max-old-space-size).');
  M('devops', 'Hard', 'CrashLoopBackOff', 'A pod is in CrashLoopBackOff and <code>kubectl logs</code> shows nothing useful. Next step?',
    ['Delete the cluster', 'kubectl logs --previous, and kubectl describe pod (events, exit codes, probe failures)', 'Scale to zero forever', 'Restart the laptop'], 1,
    '--previous shows the logs of the last crashed container. Events reveal image pull errors, OOM kills and failing probes.');
  M('devops', 'Hard', 'Burn-rate alerts', 'Why alert on SLO error-budget <b>burn rate</b> instead of "error rate > 1% for 1 minute"?',
    ['It is simpler', 'Burn-rate alerts page only when you are consuming the error budget fast enough to matter, cutting noisy pages while still catching real incidents', 'It needs no metrics', 'It ignores latency'], 1,
    'Multi-window, multi-burn-rate alerts (e.g. 14.4× over 1 h and 5 m) are the Google SRE book recommendation.');
  M('devops', 'Hard', 'Terraform drift', 'Someone changed a security group by hand in the console. What will Terraform do on the next plan/apply?',
    ['Ignore it forever', 'Detect drift between state and reality and propose reverting to the configuration (unless you update the code or ignore_changes)', 'Delete the account', 'Import it automatically into code'], 1,
    'Run plans regularly to catch drift. `terraform import` (or import blocks) brings existing resources under management.');
})();
