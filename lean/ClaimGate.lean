-- Teaching policy, not a proof of an empirical effect.
structure Evidence where
  protocol : Bool
  holdout : Bool
  independent : Bool
  provenance : Bool
  multiplicity : Bool
  analysisPass : Bool
  synthetic : Bool

def eligible (e : Evidence) : Bool :=
  e.protocol && e.holdout && e.independent &&
    e.provenance && e.multiplicity && e.analysisPass

def mayClaim (e : Evidence) : Bool :=
  eligible e && !e.synthetic

theorem no_holdout (e : Evidence) (h : e.holdout = false) :
    eligible e = false := by simp [eligible, h]

theorem no_synthetic_claim (e : Evidence) (h : e.synthetic = true) :
    mayClaim e = false := by simp [mayClaim, h]

def toy : Evidence := ⟨true, true, true, true, true, true, true⟩
example : eligible toy = true := by decide
example : mayClaim toy = false := by decide

-- Uncomment to challenge the kernel:
-- example : mayClaim toy = true := by decide
