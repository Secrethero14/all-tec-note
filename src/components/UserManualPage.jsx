import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Compass,
  FileWarning,
  Home,
  Plus,
  Send,
  Star,
  Upload,
} from 'lucide-react';

export default function UserManualPage({
  onBack,
  onGoHome,
  onGoShare,
}) {
  return (
    <section className="card">
      <div className="breadcrumb-bar">
        <div className="breadcrumb-trail">
          <button type="button" className="breadcrumb-link" onClick={onGoHome}>
            Home
          </button>
          <ChevronRight size={14} />
          <span className="breadcrumb-current">ব্যবহারবিধি (How to Use)</span>
        </div>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onBack}
        >
          <ArrowLeft size={14} />
          Back
        </button>
      </div>

      <div className="card-header">
        <h2
          className="card-title"
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <BookOpen size={20} style={{ color: 'var(--primary)' }} />
          ওয়েবসাইট ব্যবহারের সম্পূর্ণ নির্দেশিকা
        </h2>
        <p className="card-subtitle">
          নোট, CT প্রশ্ন, সলভ, স্লাইড ও সাজেশন কীভাবে খুঁজবেন এবং কীভাবে সঠিকভাবে আপলোড করবেন—সবকিছু ধাপে ধাপে নিচে দেওয়া হলো।
        </p>
      </div>

      <div className="guide-stack">
        {/* Section 1: Exploring Resources */}
        <div className="guide-block">
          <h3>
            <Compass size={18} style={{ color: 'var(--primary)' }} />
            ১. নোট বা যেকোনো রিসোর্স কীভাবে খুঁজবেন (Explore করবেন)?
          </h3>
          <ol className="guide-steps">
            <li>
              <strong>কার্ড ধরে ধাপে ধাপে যাওয়া:</strong> হোমপেজে থাকা ৭টি ক্যাটাগরি কার্ড (<em>Notes</em>, <em>CT Questions</em>, <em>Previous Year Solve</em>, <em>CT Solve</em>, <em>Teacher&apos;s Slides</em>, <em>Suggestions</em>, <em>Suggestion Solve</em>)-এর মধ্যে আপনার দরকারি কার্ডে ক্লিক করুন।
            </li>
            <li>
              <strong>ডিপার্টমেন্ট ও সেমিস্টার নির্বাচন:</strong> এরপর আপনার ডিপার্টমেন্ট (<code>YE</code>, <code>FE</code>, <code>WPE</code> বা <code>AE</code>) → <code>Level &amp; Term</code> (<code>L1-T1</code> থেকে <code>L4-T2</code>) → কাঙ্ক্ষিত <strong>Subject</strong> সিলেক্ট করুন।
            </li>
            <li>
              <strong>সার্চ বার দিয়ে দ্রুত খোঁজা (শর্টকাট):</strong> এত ধাপ পার না হয়ে সরাসরি হোমপেজের সার্চ বারে সাবজেক্টের পুরো নাম বা শর্ট ফর্ম (যেমন: <code>NTF</code>, <code>ACYM</code>, <code>CDP</code>, <code>Math-1</code>) লিখুন। রেজাল্টে ক্লিক করলেই সরাসরি ওই সাবজেক্টে চলে যাবেন।
            </li>
            <li>
              <strong>ফিল্টার ব্যবহার করা:</strong> সাবজেক্টের ভেতর ঢুকে প্রয়োজন অনুযায়ী ফিল্টার করুন—যেমন <em>Notes</em>-এ <code>Full Subject Note</code> বা <code>Chapter / Topic Note</code>; এবং <em>CT Questions</em>-এ <code>All TEC</code> বা নির্দিষ্ট ক্যাম্পাস, সেশন ও <code>CT-1 / CT-2</code>।
            </li>
            <li>
              <strong>ক্লিকেবল নাম ও ক্যাম্পাস:</strong> প্রতিটি ফাইলের নিচে থাকা আপলোডারের নাম এবং ক্যাম্পাসের নামে ক্লিক করে ওই ব্যক্তি বা ক্যাম্পাসের সব নোট একসাথে দেখতে পারবেন। এছাড়া থ্রি-বার মেনু (<code>☰</code>) থেকে <strong>Top Contributors</strong>-ও দেখা যাবে।
            </li>
          </ol>
          <div className="guide-note">
            <Star size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            <strong>চিহ্নগুলোর মানে:</strong> যে ফাইল আপনি একবার খুলেছেন, সেখানে <strong>✓ Viewed</strong> দেখাবে (কমন সাবজেক্টে অন্য ডিপার্টমেন্টে গেলেও চিনে নেবেন)। <strong>দুই-চোখ</strong> আইকন দিয়ে কতবার খোলা হয়েছে তা দেখা যায়, এবং কোনো <strong>লগইন ছাড়াই</strong> উপকারী নোটে <strong>Star</strong> দিতে পারবেন—বেশি স্টার পাওয়া ফাইল সবসময় ওপরে থাকবে।
          </div>
        </div>

        {/* Section 2: Uploading Resources */}
        <div className="guide-block">
          <h3>
            <Upload size={18} style={{ color: 'var(--primary)' }} />
            ২. নোট, CT প্রশ্ন বা রিসোর্স কীভাবে আপলোড (Share) করবেন?
          </h3>
          <ol className="guide-steps">
            <li>
              <strong>শেয়ার পেজে যান:</strong> হোমপেজের <strong>Upload Your Resources</strong> বাটনে (অথবা থ্রি-বার মেনু <code>☰</code> থেকে <em>Upload Your Resources</em>) ক্লিক করুন।
            </li>
            <li>
              <strong>সঠিক ক্যাটাগরি বেছে নিন:</strong> ওপরের ৭টি ট্যাব থেকে আপনি কী শেয়ার করতে চান তা সিলেক্ট করুন।
              <br />
              <em>বিশেষ নিয়ম:</em> <strong>Notes</strong> ট্যাবে শুধুমাত্র হ্যান্ডনোট বা স্টাডি শিট দেবেন—এখানে কোনো প্রশ্ন সলভ (PYQ বা CT Solve) দেবেন না। সলভের জন্য আলাদা ট্যাব ব্যবহার করুন।
            </li>
            <li>
              <strong>বক্সগুলো ট্যাপ করে পূরণ করুন:</strong> নিরাপত্তার জন্য কোনো অপশনই আগে থেকে সিলেক্ট করা থাকে না। <code>Tap to select...</code> লেখা ঘরগুলোতে ট্যাপ করে <code>Level &amp; Term</code>, <code>Subject</code>, নোট/সলভের ধরন এবং টাইটেল লিখুন। (কোর সাবজেক্ট হলে ডিপার্টমেন্ট অটো-সিলেক্ট হবে; আর কমন সাবজেক্ট হলে কমপক্ষে একটি ডিপার্টমেন্টের চেকবক্সে টিক দেওয়া বাধ্যতামূলক।)
            </li>
            <li>
              <strong>CT প্রশ্নের ক্ষেত্রে:</strong> CT প্রশ্নে কোনো টাইটেল লিখতে হবে না। সব ক্যাম্পাসের প্রশ্ন একসাথে থাকলে <code>All TEC</code> টিক দিন, আর কোনো একটি টার্মের সব সাবজেক্টের প্রশ্ন এক ফাইলে থাকলে Subject থেকে <code>All Subjects</code> সিলেক্ট করে শুধু নির্দিষ্ট <code>Session</code> দিন।
            </li>
            <li>
              <strong>আপনার পরিচয় (Section 3):</strong> আপনার <code>Campus</code>, <code>Student ID / Roll</code> এবং <code>Name</code> দিন। একই নামে একাধিক স্টুডেন্ট থাকায় আপনার <code>Campus + Student ID</code> আপনার ইউনিক প্রোফাইল তৈরি করবে। প্রথমবার তথ্য দিলে পরের বার অটো-ফিল হয়ে যাবে।
            </li>
            <li>
              <strong>রিভিউ ও পাবলিশ:</strong> সব শেষে <strong>Submit for Review</strong> চাপুন। অ্যাডমিন লিংক যাচাই করে <strong>Approve</strong> দেওয়ার সাথে সাথেই এটি সবার জন্য ওয়েবসাইটে লাইভ হয়ে যাবে।
            </li>
          </ol>
        </div>

        {/* Section 3: Telegram & Drive Link Rules */}
        <div className="guide-block">
          <h3>
            <Send size={18} style={{ color: 'var(--primary)' }} />
            ৩. টেলিগ্রাম ও গুগল ড্রাইভ লিংক দেওয়ার নিয়ম (খুবই গুরুত্বপূর্ণ)
          </h3>
          <ol className="guide-steps">
            <li>
              <strong>পাবলিক টেলিগ্রাম চ্যানেল বা গ্রুপের লিংক:</strong> ফাইলটি আগে থেকেই কোনো <strong>পাবলিক</strong> টেলিগ্রাম চ্যানেল বা গ্রুপে থাকলে সেখান থেকে লিংক কপি করে সরাসরি পেস্ট করতে পারেন।
            </li>
            <li>
              <strong>প্রাইভেট গ্রুপ বা চ্যানেলের লিংক কাজ করবে না:</strong> আপনার কপি করা লিংকে যদি <code>t.me/c/</code> থাকে, তবে সেটি প্রাইভেট গ্রুপ বা চ্যানেলের লিংক। ওই গ্রুপের মেম্বাররা ছাড়া ওয়েবসাইটের অন্য কেউ সেই ফাইল দেখতে পারবে না—তাই ওয়েবসাইট এই লিংক নেবে না।
            </li>
            <li>
              <strong>টেলিগ্রাম বট ব্যবহারের নিয়ম (সবার জন্য উন্মুক্ত করতে):</strong> ফাইলটি প্রাইভেট চ্যাটে, Saved Messages-এ বা আপনার ফোনে থাকলে ফর্মের <strong>Open Telegram Bot</strong> বাটনে ক্লিক করে বটকে ফাইলটি পাঠিয়ে দিন (বা ফরওয়ার্ড করুন)। বট ১ সেকেন্ডেই পাবলিক লিংক ও <code>Copy Link</code> / <code>Return to Website</code> বাটন দিয়ে দেবে।
            </li>
            <li>
              <strong>সরাসরি ছবি (Photo) আপলোড করবেন না:</strong> টেলিগ্রামে একসাথে ১০টির বেশি ছবি পাঠানো যায় না এবং ছবির সিরিয়াল ভেঙে যায়। তাই ছবিগুলোকে অবশ্যই <strong>PDF</strong> বানিয়ে (অথবা <strong>PPTX</strong> বা ডকুমেন্ট ফাইল হিসেবে) বটে পাঠান।
            </li>
            <li>
              <strong>Google Drive লিংক ব্যবহার করলে:</strong> ফাইলটি Drive-এ আপলোড করে শেয়ারিং সেটিংস অবশ্যই <strong>Anyone with the link (Viewer)</strong> করে তারপর লিংকটি পেস্ট করুন, নাহলে অন্যরা খুলতে পারবে না।
            </li>
            <li>
              <strong>ডুপ্লিকেট লিংক:</strong> একই লিংক ওয়েবসাইটে দ্বিতীয়বার সাবমিট করা যাবে না।
            </li>
          </ol>

          <div className="guide-note">
            <FileWarning size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            <span>
              যেকোনো ভুল বা মৃত (Broken) লিংক পেলে বা নিয়ম বুঝতে সমস্যা হলে অ্যাডমিনের সাথে যোগাযোগ করুন:{' '}
              <a
                href="https://www.facebook.com/profile.php?id=61579100066467"
                target="_blank"
                rel="noreferrer"
                className="author-link"
              >
                Tanay Chowdhury
              </a>
              {' '}(Founder, Retakian Syndicate) /{' '}
              <a
                href="https://www.facebook.com/share/1Cj5ErqvTC/"
                target="_blank"
                rel="noreferrer"
                className="author-link"
              >
                Rafi Chowdhury
              </a>
              {' '}(Developer).
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          marginTop: 20,
        }}
      >
        <button type="button" className="btn btn-outline" onClick={onGoHome}>
          <Home size={16} />
          Browse Home
        </button>
        <button type="button" className="btn btn-primary" onClick={onGoShare}>
          <Plus size={16} />
          Upload Your Resources
        </button>
      </div>
    </section>
  );
}
