-- Search Phenomics Lab 001: exact paired test and teaching policy.
-- Rows and design flags are imported premises, not proven empirical facts.
-- This small reference implementation is for the twelve-pair teaching fixture.
abbrev Observation := Bool × Bool

def originalCount (rows : List Observation) : Nat :=
  (rows.filter (fun x => x.1)).length

def enrichedCount (rows : List Observation) : Nat :=
  (rows.filter (fun x => x.2)).length

def gainCount (rows : List Observation) : Nat :=
  (rows.filter (fun x => !x.1 && x.2)).length

def lossCount (rows : List Observation) : Nat :=
  (rows.filter (fun x => x.1 && !x.2)).length

-- Pascal recurrence; exact natural-number arithmetic.
def choose : Nat → Nat → Nat
  | 0, 0 => 1
  | 0, _ + 1 => 0
  | _ + 1, 0 => 1
  | n + 1, k + 1 => choose n k + choose n (k + 1)

-- Two-sided exact binomial/McNemar p-value = numerator / denominator.
def exactDenominator (rows : List Observation) : Nat :=
  2 ^ (gainCount rows + lossCount rows)

def exactNumerator (rows : List Observation) : Nat :=
  let b := gainCount rows
  let c := lossCount rows
  min (exactDenominator rows)
    (2 * (List.range (min b c + 1)).foldl (fun acc k => acc + choose (b + c) k) 0)

-- p ≤ 0.05, tested without floating-point arithmetic.
def analysisPass (rows : List Observation) : Bool :=
  decide (gainCount rows > lossCount rows ∧
    20 * exactNumerator rows ≤ exactDenominator rows)

structure Evidence where
  protocol : Bool
  holdout : Bool
  independent : Bool
  provenance : Bool
  multiplicity : Bool
  pairs : List Observation
  synthetic : Bool

def eligible (e : Evidence) : Bool :=
  e.protocol && e.holdout && e.independent &&
    e.provenance && e.multiplicity && analysisPass e.pairs

def mayClaim (e : Evidence) : Bool :=
  eligible e && !e.synthetic

theorem no_holdout (e : Evidence) (h : e.holdout = false) :
    eligible e = false := by simp [eligible, h]

theorem no_synthetic_claim (e : Evidence) (h : e.synthetic = true) :
    mayClaim e = false := by simp [mayClaim, h]

-- Strong signal, every design flag simulated true.
def toy : Evidence := {
  protocol := true
  holdout := true
  independent := true
  provenance := true
  multiplicity := true
  pairs := [(false, true), (false, true), (false, true), (false, true),
            (false, true), (false, true), (false, true), (false, true),
            (true, true), (true, true), (false, false), (false, false)]
  synthetic := true
}
example : toy.pairs.length = 12 := by decide
example : originalCount toy.pairs = 2 := by decide
example : enrichedCount toy.pairs = 10 := by decide
example : gainCount toy.pairs = 8 := by decide
example : lossCount toy.pairs = 0 := by decide
example : exactNumerator toy.pairs = 2 := by decide
example : exactDenominator toy.pairs = 256 := by decide
example : analysisPass toy.pairs = true := by decide
example : eligible toy = true := by decide
example : mayClaim toy = false := by decide

-- Negative control: uncomment to challenge the kernel.
-- example : mayClaim toy = true := by decide
