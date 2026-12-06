import { Component, inject } from '@angular/core';
import { ReviewDecisionService } from '../../../services/review-decision/review-decision.ts';

@Component({
  selector: 'app-decision-review',
  standalone: true,
  templateUrl: './decision-review.html',
  styleUrl: './decision-review.scss',
})
export class DecisionReviewComponent {
  readonly decisions = inject(ReviewDecisionService);
}
