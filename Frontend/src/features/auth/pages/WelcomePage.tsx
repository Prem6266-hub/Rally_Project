import { Link } from "react-router-dom";
import { useAuth } from "../../../context/authContext";
import Icon from "../../../components/common/Icon";
import Footer from "../../../components/layout/footer";

export default function WelcomePage() {
  const {user}=useAuth();
  const features=[
    {icon:"rally",title:"Bring your team together",text:"Create shared Rally workspaces where people, goals, and progress stay connected."},
    {icon:"task",title:"Turn plans into progress",text:"Create tasks, assign owners, set due dates, and keep the next steps clear."},
    {icon:"poll",title:"Make decisions as a team",text:"Run quick polls, gather votes, and see where everyone stands."},
    {icon:"chat",title:"Keep conversations moving",text:"Discuss work in context, share updates, and keep decisions close to the work."},
  ];
  return <div className="welcome-page">
    <header className="welcome-nav">
      <Link className="welcome-brand" to="/"><span className="brand-mark"><Icon name="rally"/></span><span>Rally</span></Link>
      <Link className="button primary" to="/">Go to Dashboard<Icon name="grid"/></Link>
    </header>
    <main className="welcome-main">
      <section className="welcome-hero">
        <div className="welcome-copy">
          <span className="welcome-eyebrow">WELCOME TO RALLY</span>
          <h1>Welcome{user?.name?`, ${user.name}`:""}.<br/><span>Let’s move things forward.</span></h1>
          <p>Rally gives your team one clear place to plan work, make decisions, and stay in sync — so good ideas turn into real progress.</p>
          <Link className="button primary welcome-cta" to="/">Explore your Dashboard<Icon name="grid"/></Link>
          <div className="welcome-proof"><span className="welcome-proof-icon"><Icon name="users" size={16}/></span>One workspace for your whole team</div>
        </div>
        <div className="welcome-preview" aria-label="Preview of a Rally team workspace">
          <div className="welcome-preview-top"><div><span className="welcome-preview-label">YOUR WORKSPACE</span><strong>Product launch</strong></div><span className="welcome-live"><i/>On track</span></div>
          <div className="welcome-progress"><div><span>Team progress</span><strong>68%</strong></div><span className="welcome-progress-track"><i/></span></div>
          <div className="welcome-preview-section"><span className="welcome-preview-label">UP NEXT</span>
            <div className="welcome-preview-task"><span className="welcome-task-check"><Icon name="task" size={14}/></span><span><strong>Finalize launch plan</strong><small>Assigned to Maya · Today</small></span><span className="welcome-task-status">In progress</span></div>
            <div className="welcome-preview-task"><span className="welcome-task-check done"><Icon name="task" size={14}/></span><span><strong>Review campaign brief</strong><small>Completed · Yesterday</small></span><span className="welcome-task-done">Done</span></div>
          </div>
          <div className="welcome-preview-footer"><span className="welcome-avatar">MC</span><span className="welcome-avatar second">JR</span><span className="welcome-avatar third">AL</span><span>Teamwork, all in one place</span></div>
        </div>
      </section>
      <section className="welcome-features">
        <div className="welcome-section-heading"><span className="welcome-eyebrow">LESS SCATTER. MORE MOMENTUM.</span><h2>Everything your team needs to rally around the work.</h2><p>Keep the important things connected, from the first conversation to the final result.</p></div>
        <div className="welcome-feature-grid">{features.map(feature=><article className="welcome-feature" key={feature.title}><span className="welcome-feature-icon"><Icon name={feature.icon} size={21}/></span><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
      </section>
      <section className="welcome-bottom-cta"><div><span className="welcome-eyebrow">READY WHEN YOU ARE</span><h2>Your team’s next win starts here.</h2><p>Head to your dashboard to create a Rally or pick up where your team left off.</p></div><Link className="button primary welcome-cta" to="/">Go to Dashboard<Icon name="grid"/></Link></section>
    </main>
    <Footer/>
  </div>;
}
