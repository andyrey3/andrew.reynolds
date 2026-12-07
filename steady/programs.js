// Guided programs: each is a short course of daily steps. One step unlocks per day.
// Tips are general self-help strategies, not medical advice.
'use strict';
window.STEADY_PROGRAMS = [
  {
    id: 'schedule', tag: 'Task management', emoji: '🗓️', color: '#0f8f86',
    title: 'Manage your daily schedule',
    blurb: 'Small, flexible steps that make starting tasks easier.',
    steps: [
      ['Brain dump', 'Holding tasks in your head uses up working memory. Getting them out frees it for doing.', 'Write every task on your mind into Today. Don\'t sort them yet.'],
      ['Pick your top three', 'A list of 20 feels like a wall. Three is a plan.', 'Star three tasks that would make today a good day. Ignore the rest until they\'re done.'],
      ['Shrink the first step', 'The hardest part is starting. Make the first step so small it feels silly.', 'Open a task and tap "Break it down". Do only the first step.'],
      ['Give tasks a time', 'Tasks without a time float forever. A time turns intention into an appointment.', 'Add a time to two of today\'s tasks.'],
      ['Buffer time', 'Everything takes longer than it feels like it will. Plan for that instead of fighting it.', 'Add 50% to your guess for one task today and see how close you get.'],
      ['Same time, same place', 'Routines cut down on decisions. Fewer decisions, less friction.', 'Pick a daily time to plan your day and set it in Me → Plan time.'],
      ['Review and reset', 'A quick look back shows what worked so you can repeat it.', 'At the end of the day, move unfinished tasks to tomorrow and note one win.'],
    ],
  },
  {
    id: 'sleep', tag: 'Sleep schedule', emoji: '🌙', color: '#8a63d2',
    title: 'Establish a consistent sleep schedule',
    blurb: 'Build a simple routine for steadier sleep.',
    steps: [
      ['Pick a wake time', 'A fixed wake time anchors your body clock more than a fixed bedtime does.', 'Choose a wake-up time you can keep every day, weekends included.'],
      ['Morning light', 'Daylight soon after waking helps set your internal clock.', 'Get outside or sit by a window for 10 minutes within an hour of waking.'],
      ['Wind-down alarm', 'Bedtime sneaks up when you\'re hyperfocused. An alarm is a gentle nudge.', 'Set an alarm 45 minutes before bed called "Start winding down".'],
      ['Screens out of reach', 'Phones in bed keep the brain in "one more thing" mode.', 'Charge your phone across the room tonight.'],
      ['Caffeine cutoff', 'Caffeine can stay in your system for many hours.', 'Have your last caffeinated drink before 2pm today.'],
      ['A 3-step routine', 'Doing the same few things each night tells your brain sleep is coming.', 'Pick three calming things (e.g. shower, read, stretch) and do them in order.'],
      ['Check in', 'Small tweaks add up. Notice what helped.', 'Rate your sleep this week from 1 to 5 and keep the one habit that helped most.'],
    ],
  },
  {
    id: 'procrastination', tag: 'Procrastination', emoji: '🚀', color: '#ef6f5e',
    title: 'Beat procrastination',
    blurb: 'Get unstuck with tiny starts and kind self-talk.',
    steps: [
      ['Name the feeling', 'Putting things off is usually about a feeling (boring, scary, unclear), not laziness.', 'Pick a task you\'re avoiding and name the feeling behind it.'],
      ['The 5-minute rule', 'Agreeing to only five minutes lowers the bar enough to start. Often you keep going.', 'Start a 5-minute focus session on an avoided task.'],
      ['Make it clear', 'Vague tasks ("do taxes") are hard to start. Concrete ones ("find last year\'s W-2") aren\'t.', 'Rewrite one vague task as a specific physical action.'],
      ['Body doubling', 'Working near someone else, even on a video call, can make starting easier.', 'Do a task alongside a friend, in a café, or with a "study with me" video.'],
      ['Add a reward', 'ADHD brains respond to now-rewards more than later-rewards.', 'Pair a boring task with something you enjoy, like a playlist or a snack.'],
      ['Forgive yourself', 'Self-criticism after putting something off makes you more likely to do it again.', 'Next time you slip, say "that\'s okay, what\'s the next small step?"'],
      ['Clear one old task', 'Finishing something you\'ve dodged for ages feels great and builds trust in yourself.', 'Finish one task that\'s been hanging over you for more than a week.'],
    ],
  },
  {
    id: 'focus', tag: 'Focus', emoji: '🎯', color: '#3b9ee8',
    title: 'Tame distractions',
    blurb: 'Set up your space and time so focus comes easier.',
    steps: [
      ['Find your leaks', 'You can\'t fix distractions you don\'t notice.', 'For one hour, tally every time you get pulled away and by what.'],
      ['One tab, one task', 'Every open tab is an invitation to switch.', 'Close everything except what the current task needs.'],
      ['Silence the buzz', 'Notifications are interruptions someone else scheduled for you.', 'Turn on Do Not Disturb for your next focus session.'],
      ['Parking lot', 'Random thoughts feel urgent. Writing them down lets you return to them later.', 'Keep a note open during focus and dump stray thoughts there.'],
      ['Sprint and rest', 'Short sprints with real breaks beat long stretches of half-focus.', 'Do two 25-minute focus sessions with a 5-minute break between.'],
      ['Move your body', 'Movement can help reset attention.', 'Take a 10-minute walk before your hardest task today.'],
      ['Design your space', 'Make the thing you want to do easy and the distraction hard.', 'Put your phone in another room during one work block.'],
    ],
  },
  {
    id: 'resilience', tag: 'Resilience', emoji: '🌱', color: '#3fae5a',
    title: 'Build emotional resilience',
    blurb: 'Handle big feelings and bounce back from rough days.',
    steps: [
      ['Pause before reacting', 'A short pause gives the thinking brain time to catch up with the feeling.', 'Next time you feel a surge, take three slow breaths before you respond.'],
      ['Name it to tame it', 'Labeling an emotion can take some heat out of it.', 'Write down one strong feeling you had today and what set it off.'],
      ['Spot the story', 'Thoughts like "I always mess up" are stories, not facts.', 'Catch one all-or-nothing thought and rewrite it more fairly.'],
      ['Basics check', 'Hungry, tired or stressed? Feelings hit harder when basics are low.', 'When you feel off today, check food, water and rest first.'],
      ['Reach out', 'Connection is one of the strongest buffers against stress.', 'Send a message to someone you like, just to say hi.'],
      ['Win log', 'ADHD brains often remember failures more than wins. Even it out.', 'Write three things you did well this week, however small.'],
      ['Your reset plan', 'Having a plan before a rough moment makes it easier to use one.', 'Write a 3-step plan for what you\'ll do next time you feel overwhelmed.'],
    ],
  },
  {
    id: 'time', tag: 'Time awareness', emoji: '⏳', color: '#f5a524',
    title: 'Get a feel for time',
    blurb: 'Make time visible so it stops slipping away.',
    steps: [
      ['Guess, then time it', 'Comparing guesses with reality trains your sense of time.', 'Guess how long a task will take, then time it with Focus.'],
      ['Make time visible', 'A clock you can see beats a clock you have to check.', 'Put a visible clock or timer where you work.'],
      ['Leave-by times', 'Thinking about when to leave works better than when to arrive.', 'For your next appointment, write down a "leave by" time and set an alarm.'],
      ['Transition warnings', 'Switching tasks is hard. A heads-up makes it smoother.', 'Set a 10-minute warning before your next switch.'],
      ['Batch small stuff', 'Many tiny tasks scattered through the day break focus.', 'Group your quick tasks (emails, calls) into one 20-minute block.'],
      ['Plan the week', 'A glance at the week ahead stops surprises.', 'Spend 10 minutes listing this week\'s deadlines and events.'],
      ['Look back', 'Seeing where time actually went is eye-opening.', 'Review today: what took longer than expected, and why?'],
    ],
  },
];
