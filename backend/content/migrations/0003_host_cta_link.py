from django.db import migrations


def forwards(apps, schema_editor):
    sections = apps.get_model("content", "HomeSection").objects.using(schema_editor.connection.alias)
    for section in sections.filter(section_type="cta", title="میزبان شوید"):
        if section.configuration.get("button_url") == "/account":
            section.configuration["button_url"] = "/account?host=1"
            section.save(update_fields=["configuration"])


class Migration(migrations.Migration):
    dependencies = [("content", "0002_seed_defaults")]
    operations = [migrations.RunPython(forwards, migrations.RunPython.noop)]
