import type {Meta,StoryObj} from '@storybook/react-vite';
import {useState} from 'react';
import {Button} from '@carbon/react';
import {WeekStrip,WorkoutCard,SectionHeading} from '../patterns.tsx';
import {today,template,completedSession} from './fixtures.ts';
import '../../launch.css';

const meta={title:'Patterns/Motion',parameters:{layout:'padded'}} satisfies Meta;
export default meta;
type Story=StoryObj<typeof meta>;
export const Abertura:Story={
  render:function Render(){
    const [key,setKey]=useState(0);
    return <div style={{maxWidth:600}}>
      <div className="workout-launch" style={{position:'relative',height:300,zIndex:0,animation:'none',borderRadius:8}}>
        <div className="launch-brand" key={key}><span className="launch-symbol" aria-hidden="true"><span/><span/><span/></span><span className="launch-word">workout<span className="launch-period">.</span></span></div>
      </div>
      <Button style={{marginTop:16}} onClick={()=>setKey(k=>k+1)}>Repetir animação</Button>
    </div>;
  }
};
export const EntradaDaHome:Story={
  render:function Render(){
    const [key,setKey]=useState(0);
    return <><Button size="md" onClick={()=>setKey(k=>k+1)}>Repetir animação</Button>
      <div key={key} className="home-enter" style={{maxWidth:800,paddingTop:20}}>
        <div className="today-overview"><WeekStrip today={today} sessions={[completedSession]} onDay={()=>{}}/></div>
        <div className="today-workouts"><SectionHeading>O que vamos treinar hoje?</SectionHeading>
          <div className="workout-grid today-cards"><WorkoutCard template={template} today={today} sessions={[completedSession]} onStart={()=>{}}/></div>
        </div>
      </div>
    </>;
  }
};
