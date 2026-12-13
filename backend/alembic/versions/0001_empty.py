"""Initial revision without business tables."""
revision = '0001_empty'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    pass


def downgrade():
    raise RuntimeError('Review rollback explicitly')
