const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const asset=name=>fs.readFileSync(path.join(__dirname,'../app/src/main/assets',name),'utf8');
const profiles={
  alice:{ready:true,lang:'en',theme:'light',cursor:1,currentTopicId:'base-1',done:['base-0'],days:[0,1,2,3,4,5,6]},
  bob:{ready:true,lang:'en',theme:'dark',cursor:0,currentTopicId:'base-0',done:[],days:[0,1,2,3,4,5,6]}
};
let active='',lastAuth=null,lastSignOut=null;
const bridge={
  accountStatus:()=>JSON.stringify({enabled:true,signedIn:Boolean(active),email:active?`${active}@example.test`:'',syncPending:false}),
  loadState:()=>active?JSON.stringify(profiles[active]):'{}',
  saveState:raw=>{if(active)profiles[active]=JSON.parse(raw);},
  accountAuth:(mode,email,password,id)=>{lastAuth={mode,email,password,id};},
  accountSignOut:id=>{lastSignOut=id;},
  setTheme(){},configureReminders(){},clearReminder(){}
};
const handlers={},app={innerHTML:''};
const context=vm.createContext({
  console,Date,Intl,Number,String,Math,JSON,Set,
  setInterval(){},confirm:()=>true,
  window:{StudyBridge:bridge,scrollTo(){},open(){}},StudyBridge:bridge,
  document:{documentElement:{lang:'',dataset:{}},getElementById:id=>id==='app'?app:{},addEventListener:(name,fn)=>{handlers[name]=fn;}}
});
for(const name of ['topics.js','videos.js','practice.js','flashcards.js','v2_flashcards.js','mock.js','mock_scenarios.js','mock_variants.js','app.js'])vm.runInContext(asset(name),context);
profiles.alice.timer={day:vm.runInContext('localDate(new Date())',context),goalSec:3600,elapsedSec:0,startedAt:Date.now()-3000,topicId:'base-1'};
assert.match(app.innerHTML,/Your own account|তোমার নিজের অ্যাকাউন্ট/);
const accountForm=email=>({id:'account-form',elements:{email:{value:email},password:{value:'password123'}}});
handlers.submit({target:accountForm('alice@example.test'),submitter:{value:'signin'},preventDefault(){}});
assert.equal(lastAuth.email,'alice@example.test');
active='alice';context.window.accountReply(lastAuth.id,JSON.stringify({signedIn:true}));
assert.equal(vm.runInContext('completion()',context),1);
assert.match(app.innerHTML,/Today’s study/);
handlers.click({target:{closest:()=>({dataset:{action:'tab',tab:'settings'}})}});
assert.match(app.innerHTML,/alice@example\.test/);
handlers.click({target:{closest:()=>({dataset:{action:'account-signout'}})}});
assert.equal(profiles.alice.timer.startedAt,0);
assert.ok(profiles.alice.studySecondsByTopic['base-1']>=2);
active='';context.window.accountReply(lastSignOut,JSON.stringify({signedOut:true}));
assert.match(app.innerHTML,/Your own account|তোমার নিজের অ্যাকাউন্ট/);
handlers.submit({target:accountForm('bob@example.test'),submitter:{value:'signin'},preventDefault(){}});
active='bob';context.window.accountReply(lastAuth.id,JSON.stringify({signedIn:true}));
assert.equal(vm.runInContext('completion()',context),0);
assert.equal(vm.runInContext('state.theme',context),'dark');
assert.deepEqual(profiles.alice.done,['base-0']);
console.log('Account UI test passed: login gate, account switch, separate progress and preferences.');
