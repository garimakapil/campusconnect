from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('campus_profiles', '0002_connection_follow')]
    operations = [
        migrations.AddField(model_name='profile', name='avatar_data', field=models.TextField(blank=True, default='')),
        migrations.AddField(model_name='profile', name='cover_data', field=models.TextField(blank=True, default='')),
    ]

