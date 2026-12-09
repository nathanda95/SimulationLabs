(module
  (func (export "advance") (param $north f32) (param $south f32)
    (param $east f32) (param $west f32) (param $previous f32)
    (param $damping f32) (result f32)
    local.get $north
    local.get $south
    f32.add
    local.get $east
    f32.add
    local.get $west
    f32.add
    f32.const 0.5
    f32.mul
    local.get $previous
    f32.sub
    local.get $damping
    f32.mul))
