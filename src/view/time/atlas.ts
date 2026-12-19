/** Cooperative static painting for the late projection. The same jobs can
 * complete synchronously in an isolated still renderer or restored save. */
type Job<T> = Generator<void, T, void>
const jobs: (()=>boolean)[] = []
export function plate<T>(draw: ()=>Job<T>) {
  let result:T
  let ready=false
  let painting:Job<T> | undefined
  const step=()=>{
    if(ready) return true
    painting ??= draw()
    const response=painting.next()
    if(response.done) {
      ready=true
      result=response.value
      painting=undefined
    }
    return ready
  }
  jobs.push(step)
  return () => {
    while(!step()) { /* synchronous fallback */ }
    return result
  }
}

export function warmTime(budget=1.4) {
  if (!jobs.length) return true
  const until=performance.now()+budget
  do {
    if(jobs[0]()) jobs.shift()
  } while (jobs.length>0 && performance.now()<until)
  return !jobs.length
}
