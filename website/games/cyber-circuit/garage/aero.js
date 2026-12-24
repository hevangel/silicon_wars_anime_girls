// The GLB contains a linear deployment clip. Read its endpoints so the
// original model and the game's material-batched version share the same rig.
export function aeroTracks(animations){
  return animations.find(animation=>animation.name==='Aero boost')?.tracks ?? []
}

export function aeroRig(root,animations){
  const tracks=aeroTracks(animations).map(track=>{
    const [name,property]=track.name.split('.')
    const target=root.getObjectByName(name)[property]
    const from=target.clone().fromArray(track.values,0)
    const to=target.clone().fromArray(track.values,track.values.length-3)
    return {target,from,to}
  })
  if(!tracks.length)return null
  return amount=>{
    for(const {target,from,to} of tracks)target.lerpVectors(from,to,amount)
  }
}
