import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@/src/test-utils'
import userEvent from '@testing-library/user-event'
import { RewardCard } from '@/components/shared/reward-card'
import { rewardFixtures } from '@/src/test-utils/fixtures'

describe('RewardCard', () => {
  it('renders reward information correctly', () => {
    render(<RewardCard reward={rewardFixtures.active} />)
    expect(screen.getByText('Active Reward')).toBeInTheDocument()
    expect(screen.getByText('A great reward')).toBeInTheDocument()
    expect(screen.getByText('100')).toBeInTheDocument()
  })

  it('shows category badge when present', () => {
    render(<RewardCard reward={rewardFixtures.active} />)
    expect(screen.getByText('Electronics')).toBeInTheDocument()
  })

  it('shows stock information', () => {
    render(<RewardCard reward={rewardFixtures.active} />)
    expect(screen.getByText('50 disponíveis')).toBeInTheDocument()
  })

  it('shows out of stock message', () => {
    render(<RewardCard reward={rewardFixtures.outOfStock} />)
    expect(screen.getByText('Esgotado')).toBeInTheDocument()
  })

  it('shows redeem button when onRedeem is provided', () => {
    const onRedeem = vi.fn()
    render(<RewardCard reward={rewardFixtures.active} onRedeem={onRedeem} />)
    expect(screen.getByRole('button', { name: /resgatar/i })).toBeInTheDocument()
  })

  it('calls onRedeem when button clicked', async () => {
    const onRedeem = vi.fn()
    const user = userEvent.setup()

    render(<RewardCard reward={rewardFixtures.active} onRedeem={onRedeem} />)

    await user.click(screen.getByRole('button', { name: /resgatar/i }))

    expect(onRedeem).toHaveBeenCalledWith(rewardFixtures.active)
  })

  it('disables button when reward is out of stock', () => {
    const onRedeem = vi.fn()
    render(<RewardCard reward={rewardFixtures.outOfStock} onRedeem={onRedeem} />)

    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    expect(screen.getByText('Indisponível')).toBeInTheDocument()
  })

  it('disables button when not redeemable', () => {
    const onRedeem = vi.fn()
    render(<RewardCard reward={rewardFixtures.active} onRedeem={onRedeem} isRedeemable={false} />)

    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('shows placeholder when no image', () => {
    const noImageReward = { ...rewardFixtures.active, imageUrl: null }
    render(<RewardCard reward={noImageReward} />)
    expect(screen.getByText('Sem imagem')).toBeInTheDocument()
  })

  it('hides redeem button when onRedeem not provided', () => {
    render(<RewardCard reward={rewardFixtures.active} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('formats points with locale', () => {
    render(<RewardCard reward={rewardFixtures.expensive} />)
    expect(screen.getByText('1.000')).toBeInTheDocument()
  })
})
