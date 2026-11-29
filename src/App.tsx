import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowRight,
  Bell,
  Bookmark,
  Check,
  ChevronRight,
  Clock3,
  Compass,
  Flame,
  Home,
  Menu,
  MessageCircle,
  PenLine,
  Play,
  Plus,
  Search,
  Share2,
  Sparkles,
  ThumbsUp,
  UserRound,
  Users,
  Waves,
  X,
} from 'lucide-react'

type Branch = {
  id: number
  author: string
  initials: string
  color: string
  text: string
  votes: number
  rank: number
}

const initialBranches: Branch[] = [
  {
    id: 1,
    author: 'Mira Vale',
    initials: 'MV',
    color: '#ffde17',
    text: 'The voice belonged to her brother. The same brother she had buried three winters ago.',
    votes: 824,
    rank: 1,
  },
  {
    id: 2,
    author: 'Noah Ellis',
    initials: 'NE',
    color: '#d8edff',
    text: 'A second set of footprints appeared beside hers—forming one step at a time in the fresh snow.',
    votes: 691,
    rank: 2,
  },
  {
    id: 3,
    author: 'Inez Shaw',
    initials: 'IS',
    color: '#f7c8d5',
    text: 'She opened the locket. Inside, the tiny portrait was no longer a portrait. It was watching her.',
    votes: 538,
    rank: 3,
  },
]

function Logo() {
  return (
    <div className="logo-lockup" aria-label="Fiction Streams">
      <span className="logo-burst">
        <Waves size={22} strokeWidth={3} />
      </span>
      <span className="logo-type">
        FICTION <b>STREAMS</b>
      </span>
      <span className="logo-chat">
        <MessageCircle size={20} fill="currentColor" strokeWidth={3} />
      </span>
    </div>
  )
}

function Avatar({
  initials,
  color = '#ffde17',
  size = 'md',
}: {
  initials: string
  color?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  return (
    <span className={`avatar avatar-${size}`} style={{ backgroundColor: color }}>
      {initials}
    </span>
  )
}

function IconButton({
  label,
  children,
  active = false,
  onClick,
}: {
  label: string
  children: ReactNode
  active?: boolean
  onClick?: () => void
}) {
  return (
    <button className={`icon-button ${active ? 'active' : ''}`} aria-label={label} onClick={onClick}>
      {children}
    </button>
  )
}

function Sidebar({
  active,
  onNavigate,
  onWrite,
}: {
  active: string
  onNavigate: (item: string) => void
  onWrite: () => void
}) {
  const items = [
    ['Home', Home],
    ['Explore', Compass],
    ['Following', Users],
    ['Notifications', Bell],
    ['Profile', UserRound],
  ] as const

  return (
    <aside className="sidebar">
      <Logo />
      <nav className="side-nav" aria-label="Main navigation">
        {items.map(([label, Icon]) => (
          <button
            key={label}
            className={active === label ? 'active' : ''}
            onClick={() => onNavigate(label)}
          >
            <Icon size={22} strokeWidth={2.7} />
            <span>{label}</span>
            {label === 'Notifications' && <b className="nav-dot">3</b>}
          </button>
        ))}
      </nav>
      <button className="primary-button write-button" onClick={onWrite}>
        <PenLine size={20} strokeWidth={3} />
        Write a drop
      </button>
      <div className="mini-profile">
        <Avatar initials="JD" color="#bce6d4" />
        <div>
          <strong>Jules D.</strong>
          <span>@julesdrafts</span>
        </div>
        <Menu size={20} />
      </div>
    </aside>
  )
}

function StoryHeader() {
  return (
    <section className="story-header">
      <div className="story-kicker">
        <span>
          <Flame size={15} fill="currentColor" /> TRENDING #1
        </span>
        <span className="live-pill">LIVE</span>
      </div>
      <div className="story-title-row">
        <div>
          <h1>The Signal in the Snow</h1>
          <p>A frozen radio. A voice from the past. A warning no one should hear.</p>
        </div>
        <IconButton label="Share story">
          <Share2 size={20} strokeWidth={2.8} />
        </IconButton>
      </div>
      <div className="riverbanks">
        <span>MYSTERY</span>
        <span>DARK</span>
        <span>PG-13</span>
        <span>INK NOIR</span>
        <span className="story-stat">
          <Users size={15} /> 12.8K flowing
        </span>
      </div>
      <div className="source-line">
        <Avatar initials="AR" color="#ffde17" size="sm" />
        <span>
          Source by <strong>Arlo Reed</strong>
        </span>
        <span>•</span>
        <span>Drop 08 of 50</span>
      </div>
    </section>
  )
}

function CanonDrop({
  number,
  author,
  initials,
  children,
  image,
  alt,
  source = false,
}: {
  number: number
  author: string
  initials: string
  children: ReactNode
  image?: string
  alt?: string
  source?: boolean
}) {
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)

  return (
    <article className="canon-row">
      <div className="flow-rail">
        <span className={source ? 'source-node' : ''}>{number}</span>
      </div>
      <div className="canon-card">
        <div className="canon-meta">
          <div>
            <Avatar initials={initials} color={source ? '#ffde17' : '#f0f0f0'} size="sm" />
            <strong>{author}</strong>
            <span>@{author.toLowerCase().replace(' ', '')}</span>
          </div>
          <span className="canon-label">
            <Check size={14} strokeWidth={4} /> {source ? 'SOURCE' : 'CANON'}
          </span>
        </div>
        <p className="drop-text">{children}</p>
        {image && (
          <div className="comic-panel">
            <img src={image} alt={alt} />
            <span className="panel-tag">
              <Sparkles size={14} /> CANON PANEL
            </span>
            <button aria-label="Play canon video">
              <Play size={24} fill="currentColor" />
            </button>
          </div>
        )}
        <div className="drop-actions">
          <button className={liked ? 'active' : ''} onClick={() => setLiked(!liked)}>
            <ThumbsUp size={17} fill={liked ? 'currentColor' : 'none'} />
            {liked ? 243 : 242}
          </button>
          <button>
            <MessageCircle size={17} /> {number * 7 + 5}
          </button>
          <button className={saved ? 'active' : ''} onClick={() => setSaved(!saved)}>
            <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
          </button>
          <button>
            <Share2 size={17} />
          </button>
        </div>
      </div>
    </article>
  )
}

function BranchCard({
  branch,
  voted,
  onVote,
}: {
  branch: Branch
  voted: boolean
  onVote: (id: number) => void
}) {
  return (
    <article className={`branch-card rank-${branch.rank} ${voted ? 'voted' : ''}`}>
      {branch.rank <= 3 && <span className="rank-badge">#{branch.rank}</span>}
      <div className="branch-author">
        <Avatar initials={branch.initials} color={branch.color} size="sm" />
        <div>
          <strong>{branch.author}</strong>
          <span>{branch.rank === 1 ? 'On fire this round' : 'Branch writer'}</span>
        </div>
      </div>
      <p>{branch.text}</p>
      <div className="branch-footer">
        <strong>{branch.votes.toLocaleString()} votes</strong>
        <button onClick={() => onVote(branch.id)}>
          {voted ? <Check size={18} strokeWidth={4} /> : <ThumbsUp size={18} strokeWidth={3} />}
          {voted ? 'Voted' : 'Vote'}
        </button>
      </div>
      <div className="vote-meter">
        <span style={{ width: `${Math.max(28, 88 - (branch.rank - 1) * 18)}%` }} />
      </div>
    </article>
  )
}

function Countdown() {
  const [seconds, setSeconds] = useState(2 * 60 * 60 + 30 * 60 + 45)

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((value) => (value > 0 ? value - 1 : value)), 1000)
    return () => window.clearInterval(id)
  }, [])

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return (
    <div className="countdown" aria-label={`${hours} hours ${minutes} minutes ${secs} seconds remaining`}>
      {[hours, minutes, secs].map((part, index) => (
        <span key={index}>
          <b>{String(part).padStart(2, '0')}</b>
          <small>{['HRS', 'MIN', 'SEC'][index]}</small>
        </span>
      ))}
    </div>
  )
}

function RightRail({
  branches,
  votedId,
  onVote,
  onWrite,
}: {
  branches: Branch[]
  votedId: number | null
  onVote: (id: number) => void
  onWrite: () => void
}) {
  return (
    <aside className="right-rail">
      <div className="round-card">
        <div className="burst-title">
          <span>VOTING ACTIVE!</span>
          <h2>What happens next?</h2>
        </div>
        <div className="round-time">
          <span>
            <Clock3 size={17} /> ROUND 09 ENDS IN
          </span>
          <Countdown />
        </div>
        <div className="branches">
          {branches.map((branch) => (
            <BranchCard
              key={branch.id}
              branch={branch}
              voted={votedId === branch.id}
              onVote={onVote}
            />
          ))}
        </div>
        <button className="primary-button full-button" onClick={onWrite}>
          <Plus size={19} strokeWidth={4} /> Submit your branch
        </button>
      </div>
      <div className="pool-card">
        <div className="pool-icon">$</div>
        <div>
          <span>WRITERS’ POOL</span>
          <strong>$4,280.60</strong>
          <small>earned by this stream so far</small>
        </div>
        <ChevronRight size={22} />
      </div>
    </aside>
  )
}

function SubmitModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const [submitted, setSubmitted] = useState(false)

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="submit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" aria-label="Close" onClick={onClose}>
          <X size={22} />
        </button>
        {submitted ? (
          <div className="success-state">
            <span>
              <Check size={42} strokeWidth={4} />
            </span>
            <h2 id="modal-title">Your drop is flowing!</h2>
            <p>It’s now competing to become Drop 09. Rally your readers before the round ends.</p>
            <button className="primary-button" onClick={onClose}>
              Back to the stream
            </button>
          </div>
        ) : (
          <>
            <span className="eyebrow">ROUND 09</span>
            <h2 id="modal-title">Write the next drop</h2>
            <p className="modal-copy">One moment. One narrative job. Make every character count.</p>
            <textarea
              autoFocus
              maxLength={280}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="The radio crackled again, but this time..."
            />
            <div className="character-count">{text.length} / 280</div>
            <div className="beat-picker">
              <span>NARRATIVE BEAT</span>
              {['Twist', 'Revelation', 'Cliffhanger'].map((beat) => (
                <button key={beat}>{beat}</button>
              ))}
            </div>
            <button
              className="primary-button full-button"
              disabled={!text.trim()}
              onClick={() => setSubmitted(true)}
            >
              Submit to round <ArrowRight size={19} />
            </button>
          </>
        )}
      </section>
    </div>
  )
}

function MobileNav({ onWrite }: { onWrite: () => void }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <button className="active" aria-label="Home">
        <Home />
      </button>
      <button aria-label="Explore">
        <Search />
      </button>
      <button className="mobile-write" aria-label="Write a drop" onClick={onWrite}>
        <Plus />
      </button>
      <button aria-label="Notifications">
        <Bell />
      </button>
      <button aria-label="Profile">
        <UserRound />
      </button>
    </nav>
  )
}

export default function App() {
  const [activeNav, setActiveNav] = useState('Home')
  const [votedId, setVotedId] = useState<number | null>(null)
  const [branches, setBranches] = useState(initialBranches)
  const [showSubmit, setShowSubmit] = useState(false)

  const vote = (id: number) => {
    setBranches((current) =>
      current.map((branch) => ({
        ...branch,
        votes:
          branch.id === votedId
            ? branch.votes - 1
            : branch.id === id
              ? branch.votes + 1
              : branch.votes,
      })),
    )
    setVotedId((current) => (current === id ? null : id))
  }

  return (
    <div className="app-shell">
      <Sidebar active={activeNav} onNavigate={setActiveNav} onWrite={() => setShowSubmit(true)} />
      <main className="main-feed">
        <div className="mobile-header">
          <Logo />
          <button aria-label="Open menu">
            <Menu />
          </button>
        </div>
        <StoryHeader />
        <div className="flow-heading">
          <span>THE CANON FLOW</span>
          <div />
          <span>8 DROPS</span>
        </div>
        <CanonDrop number={1} author="Arlo Reed" initials="AR" source>
          The emergency radio had been dead for twenty years. Tonight, buried beneath the snow, it
          whispered Lena’s name.
        </CanonDrop>
        <CanonDrop
          number={6}
          author="Eli Moss"
          initials="EM"
          image="./resources/canon-woods.jpg"
          alt="Black and white comic panel of a lone figure in a winter forest"
        >
          She followed the signal beyond the last fence post, where every compass in town spun
          toward the abandoned fire tower.
        </CanonDrop>
        <CanonDrop number={7} author="Sora Quinn" initials="SQ">
          “Don’t climb,” the radio warned. Above her, a lamp blinked in the tower window: three short,
          three long, three short.
        </CanonDrop>
        <CanonDrop
          number={8}
          author="Mira Vale"
          initials="MV"
          image="./resources/canon-cave.jpg"
          alt="High contrast ink comic panel from the supplied Fiction Streams artwork"
        >
          Then the voice changed. “Lena,” it said softly, “I’m still up here.”
        </CanonDrop>
        <button className="load-canon">
          Show earlier canon drops <ChevronRight size={17} />
        </button>
      </main>
      <RightRail
        branches={branches}
        votedId={votedId}
        onVote={vote}
        onWrite={() => setShowSubmit(true)}
      />
      <MobileNav onWrite={() => setShowSubmit(true)} />
      {showSubmit && <SubmitModal onClose={() => setShowSubmit(false)} />}
    </div>
  )
}
