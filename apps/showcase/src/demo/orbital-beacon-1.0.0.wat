(module
  (func (export "advance") (param $phase f64) (param $seconds f64) (param $frequency f64) (result f64)
    local.get $phase
    local.get $seconds
    local.get $frequency
    f64.mul
    f64.add))
