import type { OutcomeMarket } from '../../types/market'

type SearchMarket = Pick<OutcomeMarket, 'question' | 'parent' | 'category' | 'underlying' | 'competition'>

// Keep the full searchable wording, including dates, thresholds and qualifiers.
// Only split a rendered question when we can account for both parts.
export function searchIdentity({ question, parent, category, underlying, competition }: SearchMarket) {
  const outcome = parent?.outcomeLabel.trim()
  if (outcome) {
    const title = parent?.title?.trim()
    if (title && [`${outcome} — ${title}`, `${outcome} - ${title}`].includes(question)) {
      return { title: outcome, context: title }
    }
    if (!question.includes(outcome)) return { title: outcome, context: question }
  }

  if (category === 'sports') {
    const separator = question.indexOf(': ')
    if (separator > 0 && separator + 2 < question.length) {
      return { title: question.slice(separator + 2), context: question.slice(0, separator) }
    }
  }

  const detail = underlying || competition
  return { title: question, context: detail && !question.includes(detail) ? detail : null }
}

// Some feeds supply a shared question and name the outcome only on its parent.
export function searchName({ question, parent }: Pick<SearchMarket, 'question' | 'parent'>) {
  const outcome = parent?.outcomeLabel.trim()
  return outcome && !question.includes(outcome) ? `${outcome} — ${question}` : question
}
