export function createBus() {
  const handlers=new Map()
  return {
    on(event,fn) {
      if(!handlers.has(event)) handlers.set(event,new Set())
      const set=handlers.get(event)
      set.add(fn)
      return ()=>set.delete(fn)
    },
    emit(event,detail) {
      for(const fn of handlers.get(event) || []) fn(detail)
    }
  }
}
