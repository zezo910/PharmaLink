import { LogIn } from 'lucide-react';
import { EmptyState } from '../../components/Feedback';

export function SignInPrompt({ text, onSignIn }: { text: string; onSignIn: () => void }) {
  return (
    <EmptyState
      icon={LogIn}
      title="Please sign in"
      text={text}
      action={
        <button
          type="button"
          onClick={onSignIn}
          className="h-10 px-5 rounded-xl bg-[#0E837D] text-white text-[13.5px] font-semibold hover:bg-[#0A6C67]"
        >
          Sign in
        </button>
      }
    />
  );
}
