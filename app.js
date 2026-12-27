(() => {
  const initial = [
    { id: 'task-a', text: 'Inspect component state', done: true },
    { id: 'task-b', text: 'Reproduce the issue', done: false },
    { id: 'task-c', text: 'Verify regression tests', done: false }
  ];
  let tasks = initial.map(t => ({...t}));
  let sequence = 0;
  let editId = null;
  const list = document.querySelector('#task-list');
  const summary = document.querySelector('#task-summary');
  const form = document.querySelector('#add-task');
  const input = document.querySelector('#task-input');
  function update(fn) { tasks = fn(tasks); render(); }
  function button(text, action, handler, label) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.dataset.action=action;
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', handler); return b;
  }
  function render() {
    list.replaceChildren();
    for (const task of tasks) {
      const li = document.createElement('li'); li.dataset.id = task.id;
      if (task.done) li.classList.add('done');
      const check = document.createElement('input'); check.type='checkbox'; check.checked=task.done; check.setAttribute('aria-label','Mark '+task.text+' complete');
      check.addEventListener('change', () => update(prev => prev.map(t => t.id===task.id ? {...t,done:check.checked} : t)));
      li.append(check);
      if (editId === task.id) {
        const editing = document.createElement('input'); editing.className='edit-input'; editing.value=task.text; editing.maxLength=100; editing.setAttribute('aria-label','Edit task name');
        const save = () => { const text=editing.value.trim(); if (!text) { editing.focus(); return; } editId=null; update(prev=>prev.map(t=>t.id===task.id?{...t,text}:t)); };
        editing.addEventListener('keydown', e=>{if(e.key==='Enter'){e.preventDefault();save()}if(e.key==='Escape'){editId=null;render()}});
        li.append(editing,button('Save','save',save),button('Cancel','cancel',()=>{editId=null;render()}));
      } else {
        const name = document.createElement('span'); name.className='task-name'; name.textContent=task.text;
        li.append(name,button('Edit','edit',()=>{editId=task.id;render();list.querySelector('.edit-input')?.focus()},'Edit '+task.text),button('Delete','delete',()=>update(prev=>prev.filter(t=>t.id!==task.id)),'Delete '+task.text));
      }
      list.append(li);
    }
    if (!tasks.length) {const empty=document.createElement('li'); empty.textContent='No tasks yet. Add a task to get started.'; list.append(empty);}
    summary.textContent=tasks.filter(t=>t.done).length+' of '+tasks.length+' complete';
  }
  form.addEventListener('submit', e=>{e.preventDefault();const text=input.value.trim();if(!text)return;update(prev=>[...prev,{id:'task-added-'+(++sequence),text,done:false}]);input.value='';input.focus()});
  document.querySelector('#reset').addEventListener('click',()=>{editId=null;tasks=initial.map(t=>({...t}));input.value='';render()});
  document.querySelector('#print').addEventListener('click',()=>window.print());
  render();
})();
