import uuid
import django.utils.timezone
from django.db import migrations, models
import django.db.models.deletion
import django.contrib.auth.models
import django.contrib.auth.validators

class Migration(migrations.Migration):
    initial = True
    dependencies = [("auth","0012_alter_user_first_name_max_length")]
    operations = [
        migrations.CreateModel(
            name="User",
            fields=[
                ("password",models.CharField(max_length=128,verbose_name="password")),
                ("last_login",models.DateTimeField(blank=True,null=True,verbose_name="last login")),
                ("is_superuser",models.BooleanField(default=False,help_text="Designates that this user has all permissions without explicitly assigning them.",verbose_name="superuser status")),
                ("id",models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False,serialize=False)),
                ("mobile",models.CharField(max_length=16,unique=True,db_index=True)),
                ("first_name",models.CharField(max_length=150,blank=True)),
                ("last_name",models.CharField(max_length=150,blank=True)),
                ("email",models.EmailField(max_length=254,blank=True)),
                ("is_staff",models.BooleanField(default=False)),
                ("is_active",models.BooleanField(default=True)),
                ("date_joined",models.DateTimeField(default=django.utils.timezone.now)),
                ("groups",models.ManyToManyField(blank=True,help_text="The groups this user belongs to. A user will get all permissions granted to each of their groups.",related_name="user_set",related_query_name="user",to="auth.group",verbose_name="groups")),
                ("user_permissions",models.ManyToManyField(blank=True,help_text="Specific permissions for this user.",related_name="user_set",related_query_name="user",to="auth.permission",verbose_name="user permissions")),
            ],
            options={"ordering":["-date_joined"]},
            managers=[("objects",django.contrib.auth.models.UserManager())],
        ),
        migrations.CreateModel(
            name="OTPChallenge",
            fields=[
                ("id",models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False,serialize=False)),
                ("mobile",models.CharField(max_length=16,db_index=True)),
                ("code_hash",models.CharField(max_length=128)),
                ("purpose",models.CharField(max_length=20,choices=[("login","ورود"),("register","ثبت‌نام"),("reset_password","بازیابی رمز"),("change_mobile","تغییر شماره")])),
                ("expires_at",models.DateTimeField(default=django.utils.timezone.now)),
                ("attempts",models.PositiveSmallIntegerField(default=0)),
                ("consumed_at",models.DateTimeField(blank=True,null=True)),
                ("created_at",models.DateTimeField(auto_now_add=True)),
            ],
            options={"ordering":["-created_at"]},
        ),
        migrations.AddIndex(model_name="otpchallenge",index=models.Index(fields=["mobile","purpose","created_at"],name="accounts_o_mobile_3eaa1f_idx")),
        migrations.CreateModel(
            name="CustomerProfile",
            fields=[
                ("id",models.BigAutoField(auto_created=True,primary_key=True,serialize=False,verbose_name="ID")),
                ("avatar_url",models.URLField(blank=True)),
                ("created_at",models.DateTimeField(auto_now_add=True)),
                ("updated_at",models.DateTimeField(auto_now=True)),
                ("user",models.OneToOneField(on_delete=django.db.models.deletion.CASCADE,related_name="profile",to="accounts.user")),
            ],
        ),
    ]
