import { Compass } from 'lucide-react';
import Button from '../components/ui/Button.jsx';

export default function NotFoundPage() {
  return (
    <div className="container page">
      <div className="not-found">
        <span className="not-found__icon" aria-hidden="true">
          <Compass size={30} />
        </span>
        <h1 className="not-found__title">الصفحة دي مش موجودة</h1>
        <p className="not-found__description">
          يمكن اللينك قديم أو فيه غلطة في الحروف. تعالى نرجع للرئيسية ونختار لعبة.
        </p>
        <Button as="a" href="#/">
          رجوع للرئيسية
        </Button>
      </div>
    </div>
  );
}
