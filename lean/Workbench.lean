-- Search Phenomics Workbench: bounded exact paired tests.
-- Imported observations and declarations are not authenticated by Lean.
set_option maxRecDepth 8192
set_option maxHeartbeats 4000000

abbrev Row := Option Int × Option Int

def complete (rows : List Row) : List (Int × Int) :=
  rows.filterMap (fun r =>
    match r.1, r.2 with
    | some a, some b => some (a, b)
    | _, _ => none)

def gains (rows : List Row) (higher : Bool) : Nat :=
  ((complete rows).filter (fun x =>
    if higher then decide (x.2 > x.1) else decide (x.2 < x.1))).length

def losses (rows : List Row) (higher : Bool) : Nat :=
  ((complete rows).filter (fun x =>
    if higher then decide (x.2 < x.1) else decide (x.2 > x.1))).length

-- Multiplicative binomial recurrence: division is exact at each step for k ≤ n.
def chooseExact (n k : Nat) : Nat :=
  if k > n then 0 else
    (List.range k).foldl (fun acc i => acc * (n - i) / (i + 1)) 1

def denominator (rows : List Row) (higher : Bool) : Nat :=
  2 ^ (gains rows higher + losses rows higher)

def numerator (rows : List Row) (higher : Bool) : Nat :=
  let b := gains rows higher
  let c := losses rows higher
  min (denominator rows higher)
    (2 * (List.range (min b c + 1)).foldl
      (fun acc k => acc + chooseExact (b + c) k) 0)

def validValue (binary : Bool) (x : Option Int) : Bool :=
  match x with
  | none => true
  | some v => if binary then decide (v = 0 ∨ v = 1)
              else decide (-1000000 ≤ v ∧ v ≤ 1000000)

structure Study where
  rows : List Row
  binary : Bool
  higher : Bool
  alphaPercent : Nat
  minNetPercent : Nat
  protocol : Bool
  holdout : Bool
  independent : Bool
  provenance : Bool
  analysisPlan : Bool
  metadataComplete : Bool
  sourceRecordsComplete : Bool
  synthetic : Bool
  externallyReviewed : Bool

def wellFormed (s : Study) : Bool :=
  decide (0 < s.rows.length ∧ s.rows.length ≤ 100 ∧
    (s.alphaPercent = 1 ∨ s.alphaPercent = 5 ∨ s.alphaPercent = 10) ∧
    s.minNetPercent ≤ 100) &&
  s.rows.all (fun r => validValue s.binary r.1 && validValue s.binary r.2)

def analysisPass (s : Study) : Bool :=
  wellFormed s &&
  decide (gains s.rows s.higher > losses s.rows s.higher ∧
    100 * numerator s.rows s.higher ≤ s.alphaPercent * denominator s.rows s.higher ∧
    100 * (gains s.rows s.higher - losses s.rows s.higher) ≥
      s.minNetPercent * (complete s.rows).length)

def readyForReview (s : Study) : Bool :=
  analysisPass s &&
  decide ((complete s.rows).length = s.rows.length) &&
  s.protocol && s.holdout && s.independent && s.provenance &&
  s.analysisPlan && s.metadataComplete && s.sourceRecordsComplete

def mayAssertEmpirical (s : Study) : Bool :=
  readyForReview s && !s.synthetic && s.externallyReviewed

theorem no_unreviewed_claim (s : Study) (h : s.externallyReviewed = false) :
    mayAssertEmpirical s = false := by simp [mayAssertEmpirical, h]

theorem no_synthetic_claim (s : Study) (h : s.synthetic = true) :
    mayAssertEmpirical s = false := by simp [mayAssertEmpirical, h]

-- Generated examples below check the browser's expected results.
