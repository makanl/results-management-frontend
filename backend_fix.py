# Backend Fix Required - Update TwoFAVerifyView

class TwoFAVerifyView(APIView):
    permission_classes = [AllowAny]  # Add this line to allow unauthenticated access
    
    def post(self, request):
        user_id = request.data.get("user_id")
        otp_code = request.data.get("otp_code")
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND
            )

        totp = pyotp.TOTP(user.otp_secret)
        if not totp.verify(otp_code):
            return Response(
                {"detail": "Invalid 2FA code."}, status=status.HTTP_401_UNAUTHORIZED
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            }
        )

